'use client'

import { Clock, Event, hhmm, isLive, minutesLeft, minutesUntil, stageInfo, stageStyle } from '@/lib/program'
import { IconArrowRight, IconStar } from './icons'

/**
 * Prvni vec na strance: co mam (ja osobne) next. Bere nejblizsi ulozenou
 * polozku - bezici, nebo dalsi v poradi. Vedle toho velke "Prekvap me".
 */
export default function NextUp({
  events,
  favorites,
  clock,
  onSelect,
  onSurprise,
}: {
  events: Event[]
  favorites: ReadonlySet<string>
  clock: Clock | null
  onSelect: (e: Event) => void
  onSurprise: () => void
}) {
  const mine = events.filter((e) => favorites.has(e.id))

  // behem campu: bezici ulozena vec, jinak prvni ulozena v budoucnu
  const running = clock ? mine.find((e) => isLive(e, clock)) : undefined
  const next =
    running ??
    (clock
      ? mine
          .filter((e) => e.dayIndex > clock.dayIndex || (e.dayIndex === clock.dayIndex && e.start > clock.minutes))
          .sort((a, b) => a.dayIndex - b.dayIndex || a.start - b.start)[0]
      : mine[0])

  const badge = (() => {
    if (!clock || !next) return null
    if (running) return { text: `ještě ${minutesLeft(running, clock)} min`, live: true }
    const dt = minutesUntil(next, clock)
    if (Number.isNaN(dt)) return { text: `${next.day} ${hhmm(next.start)}`, live: false }
    return { text: dt <= 90 ? `za ${dt} min` : `dnes ${hhmm(next.start)}`, live: false }
  })()

  return (
    <section aria-labelledby="tvoje-next" className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-stretch">
      <div className="hc-card min-w-0 flex-1 border-l-4 border-l-hc-orange">
        <h2 id="tvoje-next" className="flex items-center gap-2 px-4 pt-3 text-sm font-bold uppercase tracking-wider text-muted">
          <IconStar filled className="text-base text-hc-star" />
          Tvoje next
        </h2>
        {next ? (
          <button
            type="button"
            onClick={() => onSelect(next)}
            className="group flex w-full items-center gap-3 px-4 pb-4 pt-2 text-left"
          >
            {badge && (
              <span
                className={`shrink-0 px-2 py-0.5 text-sm font-bold tabular-nums ${
                  badge.live ? 'bg-hc-alert text-white' : 'bg-chip text-ink'
                }`}
              >
                {badge.text}
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-lg font-bold text-ink group-hover:underline">{next.title}</span>
              <span className="block truncate text-sm text-body">
                <span className="capitalize">{next.day}</span> {next.timeLabel} · {stageInfo(next.stage).name}
              </span>
            </span>
            <span
              className="hc-dot h-3 w-3 shrink-0"
              style={stageStyle(stageInfo(next.stage)).dot}
              aria-hidden="true"
            />
            <IconArrowRight className="shrink-0 text-lg text-muted" />
          </button>
        ) : (
          <p className="px-4 pb-4 pt-2 text-base text-body">
            {mine.length > 0
              ? 'Všechno uložené už proběhlo — hvězdičkou si přidej něco dalšího.'
              : 'Zatím nic uloženého — hvězdičkou u položky si postavíš vlastní program.'}
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={onSurprise}
        title="Otevře náhodnou položku — během campu z toho, kam se dá zrovna jít"
        className="hc-card flex min-h-14 shrink-0 items-center justify-center gap-2 border-2 border-ink px-6 text-lg font-bold text-ink transition hover:bg-ink hover:text-white sm:min-w-48"
      >
        <span aria-hidden="true">🎲</span> Překvap mě
      </button>
    </section>
  )
}
