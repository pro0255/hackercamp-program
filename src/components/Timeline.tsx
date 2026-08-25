'use client'

import { Clock, Event, hhmm, stageInfo, stageOrder, stageStyle } from '@/lib/program'

/** Geometrie roste se zvetsenim textu, aby se do bloku vesel i vetsi font. */
const BASE_PX_PER_MIN = 1.7
const BASE_COL_W = 260
const BASE_HEADER_H = 68

export default function Timeline({
  dayEvents,
  dayIndex,
  clock,
  favorites,
  scale,
  onSelect,
}: {
  dayEvents: Event[]
  dayIndex: number
  clock: Clock | null
  favorites: ReadonlySet<string>
  scale: number
  onSelect: (event: Event) => void
}) {
  if (dayEvents.length === 0) {
    return <p className="hc-card p-8 text-center text-base text-body">Nic neodpovídá filtru.</p>
  }

  const pxPerMin = BASE_PX_PER_MIN * scale
  const colW = BASE_COL_W * scale
  const headerH = BASE_HEADER_H * scale

  const stages = stageOrder(dayEvents)
  const dayStart = Math.floor(Math.min(...dayEvents.map((e) => e.start)) / 60) * 60
  const dayEnd = Math.ceil(Math.max(...dayEvents.map((e) => e.end)) / 60) * 60
  const height = (dayEnd - dayStart) * pxPerMin

  const hours: number[] = []
  for (let m = dayStart; m <= dayEnd; m += 60) hours.push(m)

  const nowTop = clock && clock.dayIndex === dayIndex ? (clock.minutes - dayStart) * pxPerMin : null
  const showNow = nowTop !== null && nowTop >= 0 && nowTop <= height

  return (
    <>
      <p className="mb-2 text-sm text-muted sm:hidden">Timeline se posouvá do stran. Na mobilu je pohodlnější Seznam.</p>
      <div className="hc-card overflow-x-auto">
        <div className="flex min-w-full">
          {/* casova osa */}
          <div
            className="sticky left-0 z-30 shrink-0 border-r-2 border-line bg-surface"
            style={{ width: 4.5 * 16 }}
          >
            <div style={{ height: headerH }} className="border-b-2 border-line" />
            <div className="relative" style={{ height }}>
              {hours.map((m) => (
                <div
                  key={m}
                  className="absolute right-2 -translate-y-1/2 text-sm font-bold tabular-nums text-body"
                  style={{ top: (m - dayStart) * pxPerMin }}
                >
                  {hhmm(m)}
                </div>
              ))}
              {showNow && (
                <div
                  className="absolute right-0 z-30 -translate-y-1/2 bg-hc-alert px-1 py-0.5 text-xs font-bold text-white"
                  style={{ top: nowTop! }}
                >
                  teď
                </div>
              )}
            </div>
          </div>

          {stages.map((stageName) => {
            const stage = stageInfo(stageName)
            const items = layout(dayEvents.filter((e) => e.stage === stageName))
            return (
              <div
                key={stageName}
                className="border-r-2 border-line last:border-r-0"
                style={{ flex: `1 1 ${colW}px`, minWidth: colW }}
              >
                <div
                  style={{ height: headerH }}
                  className="sticky top-0 z-20 flex flex-col justify-center gap-1 border-b-2 border-line bg-surface px-3"
                >
                  <div className="flex items-center gap-2">
                    <span className="hc-dot h-3 w-3 shrink-0" style={stageStyle(stage).dot} aria-hidden="true" />
                    <span className="truncate text-base font-bold text-ink">{stage.name}</span>
                  </div>
                  <span className="truncate text-sm text-muted">{stage.hint}</span>
                </div>

                <div className="relative" style={{ height }}>
                  {hours.map((m) => (
                    <div
                      key={m}
                      className="absolute inset-x-0 border-t border-line"
                      style={{ top: (m - dayStart) * pxPerMin }}
                      aria-hidden="true"
                    />
                  ))}

                  {showNow && (
                    <div
                      className="absolute inset-x-0 z-10 border-t-2 border-hc-alert"
                      style={{ top: nowTop! }}
                      aria-hidden="true"
                    />
                  )}

                  {items.map(({ event, col, cols }) => {
                    const live =
                      clock?.dayIndex === dayIndex && clock.minutes >= event.start && clock.minutes < event.end
                    const s = stageStyle(stageInfo(event.stage))
                    const h = Math.max((event.end - event.start) * pxPerMin, 30 * scale)
                    const compact = h < 60 * scale
                    return (
                      <button
                        key={event.id}
                        type="button"
                        onClick={() => onSelect(event)}
                        style={{
                          ...s.card,
                          top: (event.start - dayStart) * pxPerMin,
                          height: h - 4,
                          left: `calc(${(col / cols) * 100}% + 3px)`,
                          width: `calc(${100 / cols}% - 6px)`,
                        }}
                        className={`hc-tint absolute z-20 flex overflow-hidden border-l-4 px-2 text-left transition hover:brightness-95 ${
                          // button by obsah svisle vycentroval, proto explicitni zarovnani nahoru
                          compact ? 'items-center gap-2 py-0' : 'flex-col items-start justify-start py-1.5'
                        } ${live ? 'outline-3 outline-hc-alert' : ''}`}
                      >
                        <span className="text-xs tabular-nums text-body">{hhmm(event.start)}</span>
                        <span className={`block text-sm font-bold text-ink ${compact ? 'truncate' : 'line-clamp-3'}`}>
                          {favorites.has(event.id) && <span aria-hidden="true">★ </span>}
                          {event.title}
                        </span>
                        {!compact && h > 100 * scale && event.speaker && (
                          <span className="mt-1 block truncate text-sm text-body">{event.speaker}</span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </>
  )
}

/** Prekryvajici se udalosti na stejne stagi rozdeli do vedlejsich sloupcu. */
function layout(list: Event[]) {
  const sorted = [...list].sort((a, b) => a.start - b.start || a.end - b.end)
  const out: { event: Event; col: number; cols: number }[] = []
  let group: Event[] = []
  let groupEnd = -1

  const flush = () => {
    if (group.length === 0) return
    const colEnds: number[] = []
    const placed = group.map((e) => {
      let col = colEnds.findIndex((end) => end <= e.start)
      if (col === -1) col = colEnds.length
      colEnds[col] = e.end
      return { event: e, col }
    })
    placed.forEach((p) => out.push({ ...p, cols: colEnds.length }))
    group = []
    groupEnd = -1
  }

  for (const e of sorted) {
    if (group.length > 0 && e.start >= groupEnd) flush()
    group.push(e)
    groupEnd = Math.max(groupEnd, e.end)
  }
  flush()
  return out
}
