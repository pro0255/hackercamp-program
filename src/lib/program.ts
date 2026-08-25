import type { Event } from './types'

export type { Event } from './types'

export const DAYS = ['čtvrtek', 'pátek', 'sobota', 'neděle'] as const

/** Ctvrtek campu. Zdrojovy XLSX datum neobsahuje - lze prepsat pres NEXT_PUBLIC_CAMP_START (YYYY-MM-DD). */
export const CAMP_START = (() => {
  const raw = process.env.NEXT_PUBLIC_CAMP_START
  if (raw && /^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const [y, m, d] = raw.split('-').map(Number)
    return new Date(y, m - 1, d)
  }
  return new Date(2026, 7, 27)
})()

export function dateOfDay(dayIndex: number) {
  const d = new Date(CAMP_START)
  d.setDate(d.getDate() + dayIndex)
  return d
}

export function dayLabel(dayIndex: number) {
  const d = dateOfDay(dayIndex)
  return `${d.getDate()}. ${d.getMonth() + 1}.`
}

/**
 * `color` je brandovy odstin - pouziva se jen na necitelne prvky (tecka, linka).
 * `text` je ztmavena varianta s kontrastem >= 6:1 na bile, pro cokoli ctene.
 */
export type StageInfo = { name: string; hint: string; color: string; text: string }

/** Barvy jsou stopy brandoveho gradientu z hackercamp.cz. */
export const STAGES: Record<string, StageInfo> = {
  Mainframe: { name: 'Mainframe', hint: 'hlavní stage, projektor', color: '#3e7abc', text: '#1e5b9e' },
  Basecamp: { name: 'Basecamp', hint: 'druhá stage, projektor', color: '#684997', text: '#513477' },
  Backend: { name: 'Backend', hint: 'workshopy bez projektoru', color: '#2f8f86', text: '#1f6d66' },
  Peopleware: { name: 'Peopleware', hint: 'sport, relax, tělo', color: '#ee771b', text: '#8a4300' },
  'Jungle Release': { name: 'Jungle Release', hint: 'les, hudba, noc', color: '#e62271', text: '#b0135a' },
  Woodstack: { name: 'Woodstack', hint: 'hudební stage', color: '#e9444e', text: '#b3161f' },
  'Čajovna': { name: 'Čajovna', hint: 'klid, intimní formáty', color: '#b07d16', text: '#7d5800' },
  'Login / areál': { name: 'Login / areál', hint: 'areál, jídelna, les', color: '#818386', text: '#5f6163' },
}

export function stageInfo(stage: string): StageInfo {
  return STAGES[stage] ?? { name: stage, hint: '', color: '#818386', text: '#5f6163' }
}

/** Barevne varianty jedne stage - inline styly, protoze barvy prichazi z dat. */
export function stageStyle(stage: StageInfo) {
  return {
    chip: { color: stage.text, borderColor: stage.text, backgroundColor: `${stage.color}1a` },
    card: { borderColor: stage.color, backgroundColor: `${stage.color}1a` },
    dot: { backgroundColor: stage.color },
    text: { color: stage.text },
  }
}

/** Poradi sloupcu v timeline: znane stages v definovanem poradi, pak zbytek podle abecedy. */
export function stageOrder(events: Event[]): string[] {
  const present = new Set(events.map((e) => e.stage))
  const known = Object.keys(STAGES).filter((s) => present.has(s))
  const rest = [...present].filter((s) => !(s in STAGES)).sort()
  return [...known, ...rest]
}

export function hhmm(minutes: number) {
  const m = ((minutes % 1440) + 1440) % 1440
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

export type Clock = { dayIndex: number; minutes: number }

/** Minuty od pulnoci daneho dne campu; null pokud "ted" je mimo camp. */
export function campClock(now: Date): Clock | null {
  for (let i = 0; i < DAYS.length; i++) {
    const diff = (now.getTime() - dateOfDay(i).getTime()) / 60000
    if (diff >= 0 && diff < 1440) return { dayIndex: i, minutes: Math.floor(diff) }
  }
  return null
}

/** Udalosti presahujici pulnoc maji end > 1440, proto testujeme i predchozi den. */
export function isLive(e: Event, clock: Clock) {
  if (e.dayIndex === clock.dayIndex) return clock.minutes >= e.start && clock.minutes < e.end
  if (e.dayIndex === clock.dayIndex - 1) return clock.minutes + 1440 >= e.start && clock.minutes + 1440 < e.end
  return false
}

export function matchesQuery(e: Event, q: string) {
  if (!q) return true
  const needle = strip(q)
  return [e.title, e.speaker, e.handle, e.description, e.stage, e.day].some((f) => strip(f).includes(needle))
}

function strip(s: string) {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}

/** "27.–30. srpna 2026" - z CAMP_START, at je datum na jednom miste. */
export function campDateRange() {
  const first = dateOfDay(0)
  const last = dateOfDay(DAYS.length - 1)
  // cs-CZ da spravny genitiv ("30. srpna") jen kdyz je ve formatu i den
  const tail = last.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric' })
  return `${first.getDate()}.–${tail}`
}

/** URL-safe podoba nazvu stage, aby sla dat do query (?stage=jungle-release). */
export function stageSlug(stage: string) {
  return stage
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export function stageFromSlug(slug: string, events: Event[]) {
  return events.find((e) => stageSlug(e.stage) === slug)?.stage ?? null
}

/** Co se dela ve stejnou dobu jinde - kvuli rozhodovani "kam jit". */
export function overlapping(event: Event, events: Event[]) {
  return events
    .filter(
      (e) =>
        e.id !== event.id &&
        e.dayIndex === event.dayIndex &&
        e.stage !== event.stage &&
        e.start < event.end &&
        e.end > event.start,
    )
    .sort((a, b) => a.start - b.start)
}

/** Dalsi veci od stejneho cloveka (podle jmena nebo slack handle). */
export function bySamePerson(event: Event, events: Event[]) {
  const keys = [event.speaker, event.handle].filter(Boolean).map((s) => s.toLowerCase())
  if (keys.length === 0) return []
  return events.filter(
    (e) =>
      e.id !== event.id &&
      [e.speaker, e.handle].filter(Boolean).some((f) => keys.includes(f.toLowerCase())),
  )
}

/** Zbytek programu na te same stagi. */
export function sameStage(event: Event, events: Event[]) {
  return events.filter((e) => e.id !== event.id && e.stage === event.stage)
}

/** Skutecny datum a cas zacatku/konce (minuty pres pulnoc se prelijou do dalsiho dne). */
export function absoluteRange(event: Event) {
  const base = dateOfDay(event.dayIndex)
  const start = new Date(base)
  start.setMinutes(event.start)
  const end = new Date(base)
  end.setMinutes(event.end)
  return { start, end }
}

/** URL-safe podoba jmena cloveka (/hacker/jan-soubusta). */
export function personSlug(name: string) {
  return stageSlug(name)
}

/** Vsichni lide s programem: jmeno -> jejich polozky. */
export function peopleIndex(events: Event[]) {
  const map = new Map<string, { name: string; handle: string; events: Event[] }>()
  for (const e of events) {
    if (!e.speaker) continue
    const key = personSlug(e.speaker)
    if (!key) continue
    const entry = map.get(key) ?? { name: e.speaker, handle: e.handle, events: [] }
    entry.events.push(e)
    if (!entry.handle && e.handle) entry.handle = e.handle
    map.set(key, entry)
  }
  return map
}

/** Kolik minut jeste bezi / za kolik zacina - vuci hodinam campu. */
export function minutesLeft(e: Event, clock: Clock) {
  const offset = e.dayIndex === clock.dayIndex ? 0 : e.dayIndex === clock.dayIndex - 1 ? 1440 : NaN
  return e.end - (clock.minutes + offset)
}

export function minutesUntil(e: Event, clock: Clock) {
  if (e.dayIndex !== clock.dayIndex) return NaN
  return e.start - clock.minutes
}
