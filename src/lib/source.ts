import 'server-only'
import { createHash } from 'crypto'
import { promises as fs } from 'fs'
import { revalidateTag } from 'next/cache'
import { parseProgram, ProgramParseError } from './parseProgram'
import type { Program, ProgramSource } from './types'

/**
 * Vrstva pro nacteni zdrojoveho XLSX. Poradi zdroju:
 *  1. PROGRAM_XLSX_PATH - soubor na disku (pohodlne pri lokalnim vyvoji)
 *  2. PROGRAM_XLSX_URL  - odkaz na soubor, v produkci jediny zdroj
 * Program se nikam nenahrava - meni se prepsanim souboru na strane zdroje.
 */

const DRIVE_PATH = process.env.PROGRAM_XLSX_PATH || ''
const DRIVE_URL = process.env.PROGRAM_XLSX_URL || ''

/** Tag pro cache stahovaneho souboru - pres nej jde cache zneplatnit z /admin. */
export const PROGRAM_TAG = 'program-xlsx'

/** Jak dlouho se drzi stazeny soubor, nez se sahne znovu na zdroj (sekundy). */
export const CACHE_TTL = Number(process.env.PROGRAM_CACHE_TTL ?? 300) || 300

type Loaded = { buffer: Buffer; source: ProgramSource }

async function fromFile(file: string): Promise<Loaded | null> {
  try {
    const [buffer, stat] = await Promise.all([fs.readFile(file), fs.stat(file)])
    return { buffer, source: { origin: 'drive', label: file, updatedAt: stat.mtime.toISOString() } }
  } catch {
    return null
  }
}

/**
 * Z odkazu na Google Drive / Docs slozi URL, ktera vrati primo XLSX.
 * Nativni Google Sheet se stahuje pres export?format=xlsx, nahrany soubor
 * na Drivu pres download endpoint. Do promenne tak jde vlozit odkaz tak,
 * jak ho Google nabidne pres "Sdilet".
 */
export function normalizeSourceUrl(raw: string): string {
  if (!/(?:drive|docs)\.google\.com/.test(raw)) return raw
  const id = raw.match(/(?:\/d\/|[?&]id=)([\w-]{20,})/)?.[1]
  if (!id) return raw
  if (raw.includes('/spreadsheets/')) {
    return `https://docs.google.com/spreadsheets/d/${id}/export?format=xlsx`
  }
  return `https://drive.usercontent.google.com/download?id=${id}&export=download`
}

/** XLSX je ZIP, takze zacina "PK". Cokoli jineho je typicky HTML prihlasovaci stranka. */
function looksLikeXlsx(buffer: Buffer) {
  return buffer.length > 4 && buffer[0] === 0x50 && buffer[1] === 0x4b
}

async function fromUrl(url: string): Promise<Loaded | { error: string }> {
  const target = normalizeSourceUrl(url)
  let res: Response
  try {
    res = await fetch(target, { redirect: 'follow', next: { revalidate: CACHE_TTL, tags: [PROGRAM_TAG] } })
  } catch {
    return { error: `Zdroj ${target} se nepodařilo načíst (síťová chyba).` }
  }
  if (!res.ok) {
    return { error: `Zdroj odpověděl ${res.status}. Je odkaz veřejně dostupný?` }
  }

  const buffer = Buffer.from(await res.arrayBuffer())
  if (!looksLikeXlsx(buffer)) {
    return {
      error:
        'Z odkazu nepřišel XLSX, ale HTML stránka — soubor na Google Drivu nejspíš není nasdílený. ' +
        'Nastav u něj Sdílet → Obecný přístup → „Kdokoli s odkazem" (role Čtenář).',
    }
  }

  return { buffer, source: { origin: 'url', label: url, updatedAt: null } }
}

async function resolveSource(): Promise<{ loaded: Loaded | null; error: string | null }> {
  if (DRIVE_PATH) {
    const hit = await fromFile(DRIVE_PATH)
    if (hit) return { loaded: hit, error: null }
  }

  if (DRIVE_URL) {
    const hit = await fromUrl(DRIVE_URL)
    return 'buffer' in hit ? { loaded: hit, error: null } : { loaded: null, error: hit.error }
  }

  return { loaded: null, error: null }
}

let cache: { key: string; program: Program } | null = null

/** Nacte a naparsuje program. Vysledek se drzi v pameti dokud se nezmeni zdroj/mtime. */
export async function loadProgram(): Promise<Program> {
  const { loaded, error: sourceError } = await resolveSource()

  if (!loaded) {
    return {
      events: [],
      source: { origin: 'none', label: 'žádný zdroj', updatedAt: null },
      error:
        sourceError ??
        'Není nastavený zdroj programu. Doplň PROGRAM_XLSX_URL (odkaz na soubor) nebo PROGRAM_XLSX_PATH.',
    }
  }

  // u souboru staci mtime, u odkazu az obsah - hash pozna, ze se na Drivu nic nezmenilo
  const fingerprint =
    loaded.source.updatedAt ?? createHash('sha1').update(loaded.buffer).digest('hex').slice(0, 16)
  const key = `${loaded.source.origin}:${loaded.source.label}:${fingerprint}:${loaded.buffer.byteLength}`
  if (cache?.key === key) return cache.program

  let program: Program
  try {
    program = { events: parseProgram(loaded.buffer), source: loaded.source, error: null }
  } catch (e) {
    program = {
      events: [],
      source: loaded.source,
      error: e instanceof ProgramParseError ? e.message : 'Soubor se nepodařilo přečíst jako XLSX.',
    }
  }

  cache = { key, program }
  return program
}

export function invalidateProgramCache() {
  cache = null
}

/** Zneplatni cache stazeneho souboru i naparsovany vysledek (tlacitko na /admin). */
export async function refreshProgram(): Promise<Program> {
  // Next 16 chce u revalidateTag profil - { expire: 0 } znamena "hned"
  revalidateTag(PROGRAM_TAG, { expire: 0 })
  invalidateProgramCache()
  return loadProgram()
}
