'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { Event, dayLabel, overlapping, personSlug, stageInfo, stageStyle } from '@/lib/program'
import FavoriteButton from './FavoriteButton'
import { IconArrowRight, IconExternal, IconStar } from './icons'

/**
 * Nahled polozky bez opusteni timeline. Klavesnice: Esc zavira, Tab cykluje
 * uvnitr dialogu, po zavreni se fokus vraci na prvek, ze ktereho se otevrel.
 */
export default function EventDialog({
  event,
  events,
  isFavorite,
  onToggleFavorite,
  onClose,
}: {
  event: Event | null
  events: Event[]
  isFavorite: boolean
  onToggleFavorite: (id: string) => void
  onClose: () => void
}) {
  const panel = useRef<HTMLDivElement>(null)
  const opener = useRef<Element | null>(null)

  useEffect(() => {
    if (!event) return

    opener.current = document.activeElement
    panel.current?.focus()

    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
        return
      }
      if (e.key !== 'Tab' || !panel.current) return

      const focusable = panel.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      } else if (e.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) {
        e.preventDefault()
        last.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = overflow
      if (opener.current instanceof HTMLElement) opener.current.focus()
    }
  }, [event, onClose])

  if (!event) return null

  const stage = stageInfo(event.stage)
  const s = stageStyle(stage)
  const sameTime = overlapping(event, events).slice(0, 4)

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} aria-hidden="true" />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-nazev"
        tabIndex={-1}
        className="hc-card hc-bar relative max-h-[90vh] w-full overflow-y-auto sm:max-w-2xl"
      >
        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2 text-base">
              <span className="hc-chip border-2 px-2 py-0.5 font-bold" style={s.chip}>
                {stage.name}
              </span>
              <span className="font-bold capitalize text-ink">
                {event.day} {dayLabel(event.dayIndex)}
              </span>
              <span className="tabular-nums text-body">{event.timeLabel}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex min-h-12 min-w-12 shrink-0 items-center justify-center border-2 border-line text-xl font-bold text-body transition hover:bg-chip"
            >
              <span aria-hidden="true">✕</span>
              <span className="sr-only">Zavřít náhled</span>
            </button>
          </div>

          <h2 id="dialog-nazev" className="mt-3 text-2xl font-bold leading-tight text-ink">
            {event.title}
          </h2>

          {(event.speaker || event.handle) && (
            <p className="mt-1.5 text-base text-body">
              {event.speaker && (
                <Link href={`/hacker/${personSlug(event.speaker)}`} className="underline">
                  {event.speaker}
                </Link>
              )}
              {event.speaker && event.handle ? ' · ' : ''}
              {event.handle && <span className="bg-chip px-1 text-hc-link">{event.handle}</span>}
            </p>
          )}

          {event.description && (
            <p className="mt-4 whitespace-pre-line text-base leading-relaxed text-body">{event.description}</p>
          )}

          <div className="mt-5 flex flex-wrap gap-3">
            <FavoriteButton
              id={event.id}
              title={event.title}
              active={isFavorite}
              onToggle={onToggleFavorite}
              full
            />
            {event.slackUrl && (
              <a
                href={event.slackUrl}
                target="_blank"
                rel="noreferrer"
                className="flex min-h-12 items-center border-2 border-line px-4 text-base font-bold text-body transition hover:bg-chip"
              >
                Vlákno na Slacku
                <IconExternal className="ml-2 text-lg" />
              </a>
            )}
          </div>

          {sameTime.length > 0 && (
            <div className="mt-6 border-t-2 border-line pt-4">
              <h3 className="text-base font-bold text-ink">Ve stejnou dobu jinde</h3>
              <ul className="mt-2 space-y-1.5">
                {sameTime.map((e) => {
                  const other = stageInfo(e.stage)
                  return (
                    <li key={e.id} className="flex items-baseline gap-2">
                      <span
                        className="hc-dot mt-1.5 h-2.5 w-2.5 shrink-0"
                        style={stageStyle(other).dot}
                        aria-hidden="true"
                      />
                      <Link href={`/program/${e.id}`} className="text-base text-hc-link underline">
                        {e.title}
                      </Link>
                      <span className="ml-auto shrink-0 text-sm text-muted">{other.name}</span>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}

          <Link
            href={`/program/${event.id}`}
            className="mt-5 inline-flex min-h-12 items-center gap-2 text-base font-bold text-hc-link underline"
          >
            Otevřít celou stránku položky
            <IconArrowRight className="text-lg" />
          </Link>
          <p className="mt-2 flex items-center gap-2 text-sm text-muted">
            <IconStar filled={isFavorite} className="text-base" />
            Hvězdička položku odloží do „Můj program&ldquo;.
          </p>
        </div>
      </div>
    </div>
  )
}
