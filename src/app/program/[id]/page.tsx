import Link from 'next/link'
import { notFound } from 'next/navigation'
import EventTeaser from '@/components/EventTeaser'
import EventActions from '@/components/EventActions'
import SiteFooter from '@/components/SiteFooter'
import SiteHeader from '@/components/SiteHeader'
import type { Event } from '@/lib/program'
import { bySamePerson, dayLabel, overlapping, personSlug, sameStage, stageInfo, stageSlug, stageStyle } from '@/lib/program'
import { loadProgram } from '@/lib/source'

export const dynamic = 'force-dynamic'

async function find(id: string) {
  const { events } = await loadProgram()
  return { events, event: events.find((e) => e.id === id) ?? null }
}

export async function generateMetadata({ params }: PageProps<'/program/[id]'>) {
  const { id } = await params
  const { event } = await find(id)
  if (!event) return { title: 'Položka nenalezena – program Hacker Campu' }
  const when = `${event.day} ${event.timeLabel}`
  return {
    title: `${event.title} – program Hacker Campu`,
    description: `${when} · ${event.stage}${event.speaker ? ` · ${event.speaker}` : ''}`,
  }
}

export default async function EventPage({ params }: PageProps<'/program/[id]'>) {
  const { id } = await params
  const { events, event } = await find(id)
  if (!event) notFound()

  const stage = stageInfo(event.stage)
  const s = stageStyle(stage)
  const sameTime = overlapping(event, events)
  const person = bySamePerson(event, events)
  const stageRest = sameStage(event, events).filter((e) => e.dayIndex === event.dayIndex)

  return (
    <>
      <SiteHeader back={{ href: `/?den=${event.dayIndex}`, label: 'Zpět na program' }} />

      <div className="mx-auto w-full max-w-3xl px-4 pb-16 pt-6 sm:px-6">
        <article>
          <div className="hc-bar">
            <div className="mt-4 flex flex-wrap items-center gap-2 text-base">
              <Link
                href={`/?stage=${stageSlug(event.stage)}&den=${event.dayIndex}`}
                className="hc-chip border-2 px-2 py-0.5 font-bold underline"
                style={s.chip}
              >
                {stage.name}
              </Link>
              <span className="font-bold capitalize text-ink">
                {event.day} {dayLabel(event.dayIndex)}
              </span>
              <span className="tabular-nums text-body">{event.timeLabel}</span>
            </div>

            <h1 className="mt-3 text-3xl font-bold leading-tight text-ink sm:text-4xl">{event.title}</h1>

            {(event.speaker || event.handle) && (
              <p className="mt-2 text-lg text-body">
                {event.speaker && (
                  <Link href={`/hacker/${personSlug(event.speaker)}`} className="underline">
                    {event.speaker}
                  </Link>
                )}
                {event.speaker && event.handle ? ' · ' : ''}
                {event.handle && <span className="bg-chip px-1 text-hc-link">{event.handle}</span>}
              </p>
            )}
          </div>

          {event.description && (
            <p className="mt-6 whitespace-pre-line text-lg leading-relaxed text-body">{event.description}</p>
          )}

          <EventActions event={event} />
        </article>

        {sameTime.length > 0 && (
          <Related
            id="ve-stejnou-dobu"
            title="Ve stejnou dobu jinde"
            hint="Kdybys chtěl porovnat, kam jít."
            items={sameTime}
          />
        )}

        {person.length > 0 && (
          <Related
            id="stejny-clovek"
            title={`Další od ${event.speaker || event.handle}`}
            items={person}
            showDay
            footer={
              event.speaker ? (
                <Link
                  href={`/hacker/${personSlug(event.speaker)}`}
                  className="inline-block min-h-11 pt-3 text-base font-bold text-hc-link underline"
                >
                  Všechno od {event.speaker}
                </Link>
              ) : undefined
            }
          />
        )}

        {stageRest.length > 0 && (
          <Related
            id="cela-stage"
            title={`Zbytek dne na ${stage.name}`}
            items={stageRest}
            footer={
              <Link
                href={`/?stage=${stageSlug(event.stage)}&den=${event.dayIndex}`}
                className="inline-block min-h-11 pt-3 text-base font-bold text-hc-link underline"
              >
                Zobrazit celou stage {stage.name}
              </Link>
            }
          />
        )}
      </div>

      <SiteFooter />
    </>
  )
}

function Related({
  id,
  title,
  hint,
  items,
  showDay = false,
  footer,
}: {
  id: string
  title: string
  hint?: string
  items: Event[]
  showDay?: boolean
  footer?: React.ReactNode
}) {
  return (
    <section aria-labelledby={id} className="mt-10">
      <h2 id={id} className="border-b-2 border-line pb-1 text-xl font-bold text-ink">
        {title}
      </h2>
      {hint && <p className="mt-2 text-base text-muted">{hint}</p>}
      <ul className="mt-3 space-y-2">
        {items.map((e) => (
          <li key={e.id}>
            <EventTeaser event={e} showDay={showDay} />
          </li>
        ))}
      </ul>
      {footer}
    </section>
  )
}
