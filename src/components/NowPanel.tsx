'use client'

import { Clock, Event, hhmm, isLive, minutesLeft, minutesUntil, stageInfo, stageStyle } from '@/lib/program'
import { IconArrowRight, IconClock } from './icons'

/**
 * "Co ted?" - vychozi pohled behem campu: co prave bezi a co se blizi,
 * s odpoctem v minutach. Klik otevre nahled v dialogu.
 */
export default function NowPanel({
  events,
  clock,
  onSelect,
}: {
  events: Event[]
  clock: Clock
  onSelect: (e: Event) => void
}) {
  const running = events
    .filter((e) => isLive(e, clock))
    .sort((a, b) => minutesLeft(a, clock) - minutesLeft(b, clock))

  // co zacina do 90 minut - vic nez "dalsi slot", min nez cely den
  const upcoming = events
    .filter((e) => {
      const dt = minutesUntil(e, clock)
      return dt > 0 && dt <= 90
    })
    .sort((a, b) => a.start - b.start)
    .slice(0, 6)

  if (running.length === 0 && upcoming.length === 0) return null

  return (
    <section aria-labelledby="co-ted" className="hc-card hc-bar mt-6">
      <div className="p-4 sm:p-5">
        <h2 id="co-ted" className="flex items-center gap-2 text-2xl font-bold text-ink">
          <IconClock className="text-xl text-hc-alert" />
          Co teď?
        </h2>

        {running.length > 0 && (
          <ul className="mt-4 space-y-2">
            {running.map((e) => (
              <NowRow key={e.id} event={e} onSelect={onSelect} badge={leftLabel(minutesLeft(e, clock))} live />
            ))}
          </ul>
        )}

        {upcoming.length > 0 && (
          <>
            <h3 className="mt-5 text-sm font-bold uppercase tracking-wider text-muted">Blíží se</h3>
            <ul className="mt-2 space-y-2">
              {upcoming.map((e) => (
                <NowRow key={e.id} event={e} onSelect={onSelect} badge={`za ${minutesUntil(e, clock)} min`} />
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  )
}

function leftLabel(left: number) {
  if (left >= 120) return `ještě ${Math.floor(left / 60)} h`
  return `ještě ${left} min`
}

function NowRow({
  event,
  badge,
  live = false,
  onSelect,
}: {
  event: Event
  badge: string
  live?: boolean
  onSelect: (e: Event) => void
}) {
  const stage = stageInfo(event.stage)
  const s = stageStyle(stage)
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(event)}
        className="hc-tint group flex w-full items-center gap-3 border-2 border-line bg-surface p-3 text-left transition hover:bg-chip"
        style={{ borderLeftColor: stage.color, borderLeftWidth: '0.25rem' }}
      >
        <span
          className={`shrink-0 px-2 py-0.5 text-sm font-bold tabular-nums ${
            live ? 'bg-hc-alert text-white' : 'bg-chip text-ink'
          }`}
        >
          {badge}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base font-bold text-ink group-hover:underline">{event.title}</span>
          <span className="block truncate text-sm text-body">
            {stage.name}
            {event.speaker && ` · ${event.speaker}`}
          </span>
        </span>
        <span className="hc-chip hidden shrink-0 border px-1.5 text-sm font-bold sm:block" style={s.chip}>
          {hhmm(event.start)}–{hhmm(event.end % 1440)}
        </span>
        <IconArrowRight className="shrink-0 text-lg text-muted" />
      </button>
    </li>
  )
}
