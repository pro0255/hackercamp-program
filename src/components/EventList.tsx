'use client'

import Link from 'next/link'
import { Clock, DAYS, Event, dayLabel, isLive, personSlug, stageInfo, stageStyle } from '@/lib/program'
import FavoriteButton from './FavoriteButton'
import { IconArrowRight, IconClock } from './icons'

export default function EventList({
  events,
  clock,
  favorites,
  onToggleFavorite,
  groupByDay = false,
}: {
  events: Event[]
  clock: Clock | null
  favorites: ReadonlySet<string>
  onToggleFavorite: (id: string) => void
  /** Pri hledani pres cely camp potrebuje clovek videt, ktery den to je. */
  groupByDay?: boolean
}) {
  if (events.length === 0) {
    return <p className="hc-card p-8 text-center text-base text-body">Nic neodpovídá filtru.</p>
  }

  if (!groupByDay) {
    return <TimeGroups events={events} clock={clock} favorites={favorites} onToggleFavorite={onToggleFavorite} />
  }

  const days = DAYS.map((_, i) => i).filter((i) => events.some((e) => e.dayIndex === i))

  return (
    <div className="space-y-10">
      {days.map((i) => (
        <section key={i} aria-labelledby={`den-${i}`}>
          <h3 id={`den-${i}`} className="text-2xl font-bold capitalize text-ink">
            {DAYS[i]} <span className="text-lg font-normal text-muted">{dayLabel(i)}</span>
          </h3>
          <div className="mt-4">
            <TimeGroups
              events={events.filter((e) => e.dayIndex === i)}
              clock={clock}
              favorites={favorites}
              onToggleFavorite={onToggleFavorite}
              idPrefix={`d${i}`}
            />
          </div>
        </section>
      ))}
    </div>
  )
}

function TimeGroups({
  events,
  clock,
  favorites,
  onToggleFavorite,
  idPrefix = '',
}: {
  events: Event[]
  clock: Clock | null
  favorites: ReadonlySet<string>
  onToggleFavorite: (id: string) => void
  idPrefix?: string
}) {
  // seskupeni po casech zacatku - snadne "co zacina v 10:15"
  const groups: { label: string; items: Event[] }[] = []
  for (const e of events) {
    const label = e.timeLabel.split(' – ')[0]
    const last = groups[groups.length - 1]
    if (last && last.label === label) last.items.push(e)
    else groups.push({ label, items: [e] })
  }

  return (
    <div className="space-y-8">
      {groups.map((g) => {
        const headingId = `cas-${idPrefix}-${g.label.replace(':', '')}`
        return (
          <section key={g.label} aria-labelledby={headingId}>
            <h4
              id={headingId}
              className="flex items-center gap-2 border-b-2 border-line pb-1 text-xl font-bold tabular-nums text-ink"
            >
              <IconClock className="text-lg text-muted" />
              {g.label}
            </h4>
            <ul className="mt-3 space-y-3">
              {g.items.map((e) => (
                <EventRow
                  key={e.id}
                  event={e}
                  live={clock ? isLive(e, clock) : false}
                  isFavorite={favorites.has(e.id)}
                  onToggleFavorite={onToggleFavorite}
                />
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

function EventRow({
  event,
  live,
  isFavorite,
  onToggleFavorite,
}: {
  event: Event
  live: boolean
  isFavorite: boolean
  onToggleFavorite: (id: string) => void
}) {
  const stage = stageInfo(event.stage)
  const s = stageStyle(stage)

  return (
    <li className="hc-card hc-tint border-l-4" style={{ borderLeftColor: stage.color }}>
      <div className="flex items-start gap-2 p-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="hc-chip border-2 px-2 py-0.5 font-bold" style={s.chip}>
              {stage.name}
            </span>
            <span className="tabular-nums text-body">{event.timeLabel}</span>
            {live && (
              <span className="inline-flex items-center gap-1.5 bg-hc-alert px-2 py-0.5 font-bold text-white">
                <IconClock className="text-sm" />
                právě teď
              </span>
            )}
          </div>
          <h5 className="mt-2 text-lg font-bold leading-snug">
            <Link href={`/program/${event.id}`} className="text-ink hover:underline">
              {event.title}
            </Link>
          </h5>
          {event.speaker && (
            <p className="mt-1 text-base text-body">
              <Link href={`/hacker/${personSlug(event.speaker)}`} className="hover:underline">
                {event.speaker}
              </Link>
            </p>
          )}
          {event.description && (
            <p className="mt-2 line-clamp-3 whitespace-pre-line text-base leading-relaxed text-body">
              {event.description}
            </p>
          )}
          <Link
            href={`/program/${event.id}`}
            className="mt-3 inline-flex min-h-11 items-center gap-2 pt-2 text-sm font-bold text-hc-link underline"
          >
            Detail a co běží ve stejnou dobu
            <IconArrowRight className="text-base" />
          </Link>
        </div>
        <FavoriteButton
          id={event.id}
          title={event.title}
          active={isFavorite}
          onToggle={onToggleFavorite}
        />
      </div>
    </li>
  )
}
