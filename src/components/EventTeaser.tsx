import Link from 'next/link'
import { Event, stageInfo, stageStyle } from '@/lib/program'

/** Radek v seznamech "souvisejici" / "muj program" - vzdy odkaz na stranku polozky. */
export default function EventTeaser({ event, showDay = false }: { event: Event; showDay?: boolean }) {
  const stage = stageInfo(event.stage)
  const s = stageStyle(stage)
  return (
    <Link
      href={`/program/${event.id}`}
      className="hc-tint flex min-h-12 items-start gap-3 border-2 border-line bg-surface p-3 transition hover:bg-chip"
      style={{ borderLeftColor: stage.color, borderLeftWidth: '0.25rem' }}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2 text-sm text-body">
          {showDay && <span className="capitalize">{event.day}</span>}
          <span className="tabular-nums">{event.timeLabel}</span>
          <span className="hc-chip border px-1.5 font-bold" style={s.chip}>
            {stage.name}
          </span>
        </div>
        <div className="mt-1 text-base font-bold leading-snug text-ink">{event.title}</div>
        {event.speaker && <div className="text-sm text-body">{event.speaker}</div>}
      </div>
    </Link>
  )
}
