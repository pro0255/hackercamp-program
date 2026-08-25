'use client'

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  Clock,
  DAYS,
  Event,
  campClock,
  dayLabel,
  isLive,
  matchesQuery,
  minutesUntil,
  stageFromSlug,
  stageInfo,
  stageOrder,
  stageSlug,
  stageStyle,
} from '@/lib/program'
import { getServerSnapshot, getSnapshot, subscribe, toggleFavorite } from '@/lib/favorites'
import { usePrefs } from './PrefsProvider'
import { IconFilter, IconList, IconSearch, IconStar, IconTimeline } from './icons'
import EventDialog from './EventDialog'
import NextUp from './NextUp'
import NowPanel from './NowPanel'
import Timeline from './Timeline'
import EventList from './EventList'
import MyProgram from './MyProgram'

type View = 'list' | 'timeline'
type DaySelection = number | typeof ALL

/** Hodnota v URL pro "hledat pres cely camp". */
const ALL = 'vse'

const VIEWS = [
  { value: 'list' as const, label: 'Seznam', Icon: IconList },
  { value: 'timeline' as const, label: 'Timeline', Icon: IconTimeline },
]

export default function ProgramView({ events }: { events: Event[] }) {
  const router = useRouter()
  const params = useSearchParams()
  const favorites = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  const { scale } = usePrefs()

  const [now, setNow] = useState<Date | null>(null)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [preview, setPreview] = useState<Event | null>(null)

  // stav ze URL, aby byl kazdy pohled odkazovatelny (posli na Slack a otevre se stejne)
  const dayParam = params.get('den')
  const dayFromUrl = Number(dayParam)
  const [day, setDay] = useState<DaySelection>(
    dayParam === ALL ? ALL : Number.isInteger(dayFromUrl) && DAYS[dayFromUrl] ? dayFromUrl : 0,
  )
  const view: View = params.get('pohled') === 'timeline' ? 'timeline' : 'list'
  const query = params.get('q') ?? ''
  const stageParam = params.get('stage')
  const activeStage = stageParam ? stageFromSlug(stageParam, events) : null
  const onlyFavorites = params.get('moje') === '1'

  const setParam = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString())
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === '') next.delete(k)
      else next.set(k, v)
    }
    router.replace(next.size ? `/?${next}` : '/', { scroll: false })
  }

  // cas jen na klientovi; prvni tik zaroven skoci na aktualni den campu
  const jumped = useRef(false)
  useEffect(() => {
    const tick = () => {
      const value = new Date()
      setNow(value)
      if (!jumped.current) {
        jumped.current = true
        if (!params.has('den')) {
          const c = parseSimulatedClock(params.get('cas')) ?? campClock(value)
          if (c) setDay(c.dayIndex)
        }
      }
    }
    tick()
    const t = setInterval(tick, 30_000)
    return () => clearInterval(t)
  }, [params])

  // ladeni pred campem: ?cas=1-21:30 simuluje patek 21:30
  const simulated = parseSimulatedClock(params.get('cas'))
  const clock: Clock | null = simulated ?? (now ? campClock(now) : null)
  const allStages = useMemo(() => stageOrder(events), [events])
  const scoped = useMemo(
    () => (day === ALL ? events : events.filter((e) => e.dayIndex === day)),
    [events, day],
  )

  const matches = (e: Event) =>
    matchesQuery(e, query) &&
    (!activeStage || e.stage === activeStage) &&
    (!onlyFavorites || favorites.has(e.id))

  const filtered = scoped.filter(matches)
  const activeFilterCount = (query ? 1 : 0) + (activeStage ? 1 : 0) + (onlyFavorites ? 1 : 0)

  const surprise = () => {
    // behem campu prekvapujeme tim, kam se da opravdu jit; jinak cimkoli z vyberu
    const pool = clock
      ? events.filter((e) => isLive(e, clock) || (minutesUntil(e, clock) > 0 && minutesUntil(e, clock) <= 120))
      : filtered
    const from = pool.length > 0 ? pool : events
    setPreview(from[Math.floor(Math.random() * from.length)] ?? null)
  }

  return (
    <div className="mx-auto w-full max-w-[90rem] px-4 pb-16 pt-6 sm:px-6">
      <div className="hc-bar">
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-ink sm:text-5xl">Program</h1>
        <p className="mt-2 text-base text-body">
          Vyber si, kam půjdeš. Hvězdičkou si položku odložíš do <strong className="text-ink">Můj program</strong>.
        </p>
      </div>

      <NextUp events={events} favorites={favorites} clock={clock} onSelect={setPreview} onSurprise={surprise} />

      {clock && <NowPanel events={events} clock={clock} onSelect={setPreview} />}

      <MyProgram events={events} favorites={favorites} />

      {/* Vyber dne - na mobilu vodorovne rolovatelny */}
      <nav aria-label="Dny campu" className="mt-8 -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <ul className="flex min-w-max gap-2">
          {([ALL, ...DAYS.map((_, i) => i)] as DaySelection[]).map((value) => {
            const on = day === value
            const d = value === ALL ? 'Celý camp' : DAYS[value as number]
            return (
              <li key={String(value)}>
                <button
                  type="button"
                  onClick={() => {
                    setDay(value)
                    setParam({ den: value === ALL ? ALL : String(value) })
                  }}
                  aria-current={on ? 'true' : undefined}
                  className={`flex min-h-12 items-center justify-center gap-2 border-2 px-4 text-base capitalize transition ${
                    on ? 'border-ink bg-ink font-bold text-white' : 'border-line bg-surface text-body hover:bg-chip'
                  }`}
                >
                  <span className="leading-none">{d}</span>
                  {value !== ALL && (
                    <span className={`text-sm leading-none ${on ? 'text-white/80' : 'text-muted'}`}>
                      {dayLabel(value as number)}
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Hledani + filtry */}
      <div className="mt-3 flex flex-wrap items-stretch gap-2">
        <div className="relative flex min-w-full flex-1 sm:min-w-0">
          <label htmlFor="hledat" className="sr-only">
            Hledat v programu
          </label>
          <IconSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-lg text-muted" />
          <input
            id="hledat"
            type="search"
            defaultValue={query}
            onChange={(e) => {
              const value = e.target.value
              // hledani ma smysl pres cely camp, ne jen v aktualne vybranem dni
              if (value && day !== ALL) {
                setDay(ALL)
                setParam({ q: value, den: ALL })
              } else {
                setParam({ q: value })
              }
            }}
            placeholder="Hledat téma nebo jméno…"
            className="min-h-12 w-full border-2 border-line bg-surface pl-10 pr-3 text-base text-ink placeholder:text-muted focus:border-hc-link focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={() => setParam({ moje: onlyFavorites ? null : '1' })}
          aria-pressed={onlyFavorites}
          className={`inline-flex min-h-12 items-center justify-center border-2 px-4 text-base font-bold transition ${
            onlyFavorites ? 'border-hc-star bg-hc-orange/15 text-hc-star' : 'border-line bg-surface text-body hover:bg-chip'
          }`}
        >
          <IconStar filled={onlyFavorites} className="mr-2 text-lg" /> Jen moje
          {favorites.size > 0 && ` (${favorites.size})`}
        </button>

        <button
          type="button"
          onClick={() => setFiltersOpen((v) => !v)}
          aria-expanded={filtersOpen}
          aria-controls="filtr-stage"
          className="inline-flex min-h-12 items-center justify-center border-2 border-line bg-surface px-4 text-base font-bold text-body transition hover:bg-chip sm:hidden"
        >
          <IconFilter className="mr-2 text-lg" /> Stage{activeStage ? ' (1)' : ''}
        </button>

        <div className="flex border-2 border-line" role="group" aria-label="Způsob zobrazení">
          {VIEWS.map(({ value, label, Icon }) => (
            <button
              key={value}
              type="button"
              onClick={() => setParam({ pohled: value === 'list' ? null : value })}
              aria-pressed={view === value}
              className={`flex min-h-12 items-center gap-2 px-4 text-base transition ${
                view === value ? 'bg-chip font-bold text-ink' : 'bg-surface text-body hover:bg-chip'
              }`}
            >
              <Icon className="text-lg" />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div id="filtr-stage" className={`mt-3 flex-wrap gap-2 ${filtersOpen ? 'flex' : 'hidden sm:flex'}`}>
        {allStages.map((s) => {
          const info = stageInfo(s)
          const style = stageStyle(info)
          const on = activeStage === s
          return (
            <button
              key={s}
              type="button"
              onClick={() => setParam({ stage: on ? null : stageSlug(s) })}
              aria-pressed={on}
              style={on ? style.chip : undefined}
              className={`hc-chip flex min-h-11 items-center gap-2 border-2 px-3 text-sm transition ${
                on ? 'font-bold' : 'border-line bg-surface text-body hover:bg-chip'
              }`}
            >
              <span className="hc-dot h-2.5 w-2.5 shrink-0" style={style.dot} aria-hidden="true" />
              {info.name}
            </button>
          )
        })}
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={() => setParam({ stage: null, q: null, moje: null })}
            className="inline-flex min-h-11 items-center px-3 text-sm font-bold text-hc-link underline"
          >
            Zrušit filtry ({activeFilterCount})
          </button>
        )}
      </div>

      <main id="program" className="mt-6">
        <h2 className="sr-only">
          {day === ALL ? 'Celý camp' : DAYS[day]} – {view === 'list' ? 'seznam' : 'timeline'}
        </h2>
        <p aria-live="polite" className="mb-3 text-sm text-muted">
          {filtered.length === scoped.length
            ? `${scoped.length} položek`
            : `${filtered.length} z ${scoped.length} položek`}
          {day === ALL && ' napříč všemi dny'}
        </p>
        {view === 'list' ? (
          <EventList
            events={filtered}
            clock={clock}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
            groupByDay={day === ALL}
          />
        ) : day === ALL ? (
          // jedna mrizka pro cely camp by michala dny dohromady - proto den po dni
          <div className="space-y-10">
            {DAYS.map((_, i) => i)
              .filter((i) => filtered.some((e) => e.dayIndex === i))
              .map((i) => (
                <section key={i} aria-labelledby={`tl-den-${i}`}>
                  <h3 id={`tl-den-${i}`} className="mb-3 text-2xl font-bold capitalize text-ink">
                    {DAYS[i]} <span className="text-lg font-normal text-muted">{dayLabel(i)}</span>
                  </h3>
                  <Timeline
                    dayEvents={filtered.filter((e) => e.dayIndex === i)}
                    dayIndex={i}
                    clock={clock}
                    favorites={favorites}
                    scale={scale}
                    onSelect={setPreview}
                  />
                </section>
              ))}
          </div>
        ) : (
          <Timeline
            dayEvents={filtered}
            dayIndex={day}
            clock={clock}
            favorites={favorites}
            scale={scale}
            onSelect={setPreview}
          />
        )}
      </main>

      <EventDialog
        event={preview}
        events={events}
        isFavorite={preview ? favorites.has(preview.id) : false}
        onToggleFavorite={toggleFavorite}
        onClose={() => setPreview(null)}
      />
    </div>
  )
}

function parseSimulatedClock(raw: string | null): Clock | null {
  const m = raw?.match(/^([0-3])-(\d{1,2}):(\d{2})$/)
  if (!m) return null
  return { dayIndex: Number(m[1]), minutes: Number(m[2]) * 60 + Number(m[3]) }
}
