import 'server-only'
import { promises as fs } from 'fs'
import path from 'path'
import { parseProgram, ProgramParseError } from './parseProgram'
import type { Program, ProgramSource } from './types'

/**
 * Vrstva pro nacteni zdrojoveho XLSX. Poradi zdroju:
 *  1. PROGRAM_XLSX_PATH  - soubor na (i sitovem / externim) disku, primarni zdroj
 *  2. PROGRAM_XLSX_URL   - primy download link (Google Drive, S3, ...)
 *  3. nahrany soubor v DATA_DIR (rucni upload pres /admin)
 * Prvni dostupny vyhrava; pokud selze, zkousi se dalsi v poradi.
 */
export const UPLOAD_DIR = process.env.PROGRAM_DATA_DIR || path.join(process.cwd(), '.data')
export const UPLOAD_FILE = path.join(UPLOAD_DIR, 'program.xlsx')

const DRIVE_PATH = process.env.PROGRAM_XLSX_PATH || ''
const DRIVE_URL = process.env.PROGRAM_XLSX_URL || ''

type Loaded = { buffer: Buffer; source: ProgramSource }

async function fromFile(file: string, origin: 'drive' | 'upload'): Promise<Loaded | null> {
  try {
    const [buffer, stat] = await Promise.all([fs.readFile(file), fs.stat(file)])
    return {
      buffer,
      source: { origin, label: origin === 'drive' ? file : path.basename(file), updatedAt: stat.mtime.toISOString() },
    }
  } catch {
    return null
  }
}

async function fromUrl(url: string): Promise<Loaded | null> {
  try {
    const res = await fetch(url, { cache: 'no-store' })
    if (!res.ok) return null
    const buffer = Buffer.from(await res.arrayBuffer())
    return { buffer, source: { origin: 'url', label: url, updatedAt: new Date().toISOString() } }
  } catch {
    return null
  }
}

async function resolveSource(): Promise<Loaded | null> {
  if (DRIVE_PATH) {
    const hit = await fromFile(DRIVE_PATH, 'drive')
    if (hit) return hit
  }
  if (DRIVE_URL) {
    const hit = await fromUrl(DRIVE_URL)
    if (hit) return hit
  }
  return fromFile(UPLOAD_FILE, 'upload')
}

let cache: { key: string; program: Program } | null = null

/** Nacte a naparsuje program. Vysledek se drzi v pameti dokud se nezmeni zdroj/mtime. */
export async function loadProgram(): Promise<Program> {
  const loaded = await resolveSource()

  if (!loaded) {
    return {
      events: [],
      source: { origin: 'none', label: 'žádný zdroj', updatedAt: null },
      error:
        'Zatím není nahraný žádný program. Nahraj XLSX na /admin, nebo nastav PROGRAM_XLSX_PATH / PROGRAM_XLSX_URL.',
    }
  }

  const key = `${loaded.source.origin}:${loaded.source.label}:${loaded.source.updatedAt}:${loaded.buffer.byteLength}`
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

/** Ulozi nahrany soubor a overi, ze jde naparsovat. Vraci pocet nactenych polozek. */
export async function saveUpload(buffer: Buffer): Promise<number> {
  const count = parseProgram(buffer).length // validace pred zapisem
  await fs.mkdir(UPLOAD_DIR, { recursive: true })
  await fs.writeFile(UPLOAD_FILE, buffer)
  invalidateProgramCache()
  return count
}
