import * as XLSX from 'xlsx'
import type { Event } from './types'

/** List ve zdrojovem XLSX, ze ktereho se program cte. */
export const SHEET_CANDIDATES = ['Více infa o přednáškách a works']

const DAY_ORDER: Record<string, number> = { 'čtvrtek': 0, 'pátek': 1, 'sobota': 2, 'neděle': 3 }

/** Sjednoceni ruznych zapisu stagi ve zdroji na kanonicky nazev. */
const STAGE_MAP: Record<string, string> = {
  'mainframe': 'Mainframe',
  'basecamp': 'Basecamp',
  'backend': 'Backend',
  'peopleware': 'Peopleware',
  'jungle release': 'Jungle Release',
  'woodstack': 'Woodstack',
  'čajovna': 'Čajovna',
  'login': 'Login / areál',
  'login / areál': 'Login / areál',
  'login / les': 'Login / areál',
  'login / jídelna': 'Login / areál',
}

/**
 * Zdrojovy sesit prosel nekolika exporty, takze text v bunkach nese jejich sediment:
 * literalni "\\n" misto zlomu radku, zdvojene uvozovky z CSV a cela hodnota obalena
 * v uvozovkach. Bez tohoto uklidu se anotace zobrazi jako jeden slepenec.
 */
export function cleanText(raw: unknown): string {
  if (raw === null || raw === undefined) return ''
  let text = String(raw)

  // CSV artefakty: obalujici uvozovky a zdvojene uvozovky uvnitr
  text = text.replace(/\r\n?/g, '\n')
  text = text.replace(/^\s*"([\s\S]*)"\s*$/, '$1')
  text = text.replace(/""/g, '"')

  // literalni escape sekvence, ktere se do bunky dostaly jako text
  text = text.replace(/\\r\\n|\\n|\\r/g, '\n').replace(/\\t/g, ' ')

  // sjednoceni mezer a prazdnych radku
  text = text
    .split('\n')
    .map((line) => line.replace(/[ \t\u00a0]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')

  return text.trim()
}

/** Jednoradkove hodnoty (nazev, jmeno, stage) - zlomy radku tam nemaji co delat. */
function cell(v: unknown): string {
  return cleanText(v).replace(/\n+/g, ' ').trim()
}

/** '18:40- 19:30' -> [1120, 1170] v minutach od pulnoci; konec pres pulnoc se posune za 24h. */
function parseTime(raw: string): [number, number] | null {
  const parts = [...raw.matchAll(/(\d{1,2})[:.](\d{2})/g)]
  if (parts.length === 0) return null
  const toMin = (m: RegExpMatchArray) => Number(m[1]) * 60 + Number(m[2])
  const start = toMin(parts[0])
  let end = parts.length > 1 ? toMin(parts[1]) : start + 60
  if (end <= start) end += 24 * 60
  return [start, end]
}

function hhmm(m: number) {
  const x = ((m % 1440) + 1440) % 1440
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`
}

function slug(s: string) {
  return s
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export class ProgramParseError extends Error {}

/**
 * Prevede XLSX (buffer) na seznam udalosti.
 * Ocekava list s hlavickou: Den | Čas | Stage | Téma | ID | slack link | Jméno | Příjmení | handle | Název + Anotace
 */
export function parseProgram(buffer: Buffer): Event[] {
  const wb = XLSX.read(buffer, { type: 'buffer' })
  const sheetName = SHEET_CANDIDATES.find((n) => wb.SheetNames.includes(n)) ?? wb.SheetNames[0]
  const sheet = wb.Sheets[sheetName]
  if (!sheet) throw new ProgramParseError(`Sešit neobsahuje list "${SHEET_CANDIDATES[0]}".`)

  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, blankrows: false, raw: false })

  const events: Event[] = []
  rows.slice(1).forEach((row, i) => {
    const [day, time, stage, title, id, link, first, last, handle] = Array.from(
      { length: 9 },
      (_, k) => cell(row?.[k]),
    )
    const desc = cleanText(row?.[9]) // anotace si zlomy radku ponecha
    const dayKey = day.toLowerCase()
    if (!time || !(dayKey in DAY_ORDER)) return // hlavicky sekci ("ČTVRTEK") a prazdne radky

    const parsed = parseTime(time)
    if (!parsed) return
    const [start, end] = parsed

    const speaker = [first, last].filter(Boolean).join(' ')
    events.push({
      id: id || `${slug(dayKey)}-${start}-${slug(title).slice(0, 24)}-${i}`,
      day: dayKey,
      dayIndex: DAY_ORDER[dayKey],
      start,
      end,
      timeLabel: `${hhmm(start)} – ${hhmm(end)}`,
      stage: STAGE_MAP[stage.toLowerCase()] ?? (stage || 'Ostatní'),
      title,
      speaker,
      handle,
      slackUrl: link.startsWith('http') ? link : '',
      description: desc,
    })
  })

  if (events.length === 0) {
    throw new ProgramParseError(`V listu "${sheetName}" se nenašly žádné položky programu.`)
  }

  events.sort((a, b) => a.dayIndex - b.dayIndex || a.start - b.start || a.stage.localeCompare(b.stage))
  return events
}
