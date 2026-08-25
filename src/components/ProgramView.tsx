'use client'

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  Clock,
  DAYS,
  Event,
  campClock,
  dayLabel,
  hhmm,
  isLive,
  matchesQuery,
  stageFromSlug,
  stageInfo,
  stageOrder,
  stageSlug,
  stageStyle,
} from '@/lib/program'
import { getServerSnapshot, getSnapshot, subscribe, toggleFavorite } from '@/lib/favorites'
import { usePrefs } from './PrefsProvider'
import { IconClock, IconFilter, IconList, IconSearch, IconStar, IconTimeline } from './icons'
import EventDialog from './EventDialog'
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
          const c = campClock(value)
          if (c) setDay(c.dayIndex)
        }
      }
    }
    tick()
    const t = setInterval(tick, 30_000)
    return () => clearInterval(t)
  }, [params])

  const clock: Clock | null = now ? campClock(now) : null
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
  const liveNow = clock ? events.filter((e) => isLive(e, clock)) : []
  const upNext = clock
    ? events
        .filter((e) => e.dayIndex === clock.dayIndex && e.start > clock.minutes)
        .sort((a, b) => a.start - b.start)
        .filter((e, _, arr) => e.start === arr[0].start)
    : []

  const activeFilterCount = (query ? 1 : 0) + (activeStage ? 1 : 0) + (onlyFavorites ? 1 : 0)

  return (
    <div className="mx-auto w-full max-w-[90rem] px-4 pb-16 pt-6 sm:px-6">
      <div className="hc-bar">
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-ink sm:text-5xl">Program</h1>
        <p className="mt-2 text-base text-body">
          Vyber si, kam půjdeš. Hvězdičkou si položku odložíš do <strong className="text-ink">Můj program</strong>.
        </p>
      </div>

      {clock && (liveNow.length > 0 || upNext.length > 0) && (
        <section aria-labelledby="prave-ted" className="mt-6 grid gap-4 sm:grid-cols-2">
          <h2 id="prave-ted" className="sr-only">
            Aktuálně
          </h2>
          <NowCard title="Právě teď" live items={liveNow} />
          <NowCard title={upNext.length > 0 ? `Následuje v ${hhmm(upNext[0].start)}` : 'Následuje'} items={upNext} />
        </section>
      )}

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

function NowCard({ title, live = false, items }: { title: string; live?: boolean; items: Event[] }) {
  return (
    <div className={`hc-card border-l-4 p-4 ${live ? 'border-l-hc-red' : 'border-l-line'}`}>
      <h3
        className={`flex items-center gap-2 text-sm font-bold uppercase tracking-wider ${
          live ? 'text-hc-alert' : 'text-muted'
        }`}
      >
        <IconClock className="text-base" />
        {title}
      </h3>
      {items.length === 0 ? (
        <p className="mt-2 text-base text-muted">Nic naplánovaného.</p>
      ) : (
        <ul className="mt-2 space-y-2">
          {items.map((e) => {
            const stage = stageInfo(e.stage)
            return (
              <li key={e.id} className="flex items-baseline gap-2">
                <span className="hc-dot mt-1.5 h-2.5 w-2.5 shrink-0" style={stageStyle(stage).dot} aria-hidden="true" />
                <a href={`/program/${e.id}`} className="text-base font-bold text-hc-link underline">
                  {e.title}
                </a>
                <span className="ml-auto shrink-0 text-sm" style={stageStyle(stage).text}>
                  {stage.name}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
