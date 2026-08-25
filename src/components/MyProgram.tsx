'use client'

import { useState } from 'react'
import { Event } from '@/lib/program'
import EventTeaser from './EventTeaser'
import { IconCheck, IconLink, IconStar } from './icons'

/** "Muj program" - to, co si clovek naklikal, pohromade a k poslani dal. */
export default function MyProgram({
  events,
  favorites,
}: {
  events: Event[]
  favorites: ReadonlySet<string>
}) {
  const [copied, setCopied] = useState(false)
  const picked = events.filter((e) => favorites.has(e.id))

  if (picked.length === 0) return null

  const ids = picked.map((e) => e.id).join(',')
  const shareUrl =
    typeof window === 'undefined' ? '' : `${window.location.origin}/muj-program?ids=${ids}`

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 3000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <section aria-labelledby="muj-program" className="hc-card hc-bar mt-6">
      <div className="p-4 sm:p-5">
        <h2 id="muj-program" className="flex items-center gap-2 text-xl font-bold text-ink">
          <IconStar filled className="text-hc-star" />
          Můj program <span className="text-base font-normal text-muted">({picked.length})</span>
        </h2>

        <ul className="mt-3 space-y-2">
          {picked.map((e) => (
            <li key={e.id}>
              <EventTeaser event={e} showDay />
            </li>
          ))}
        </ul>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={copy}
            className="flex min-h-12 items-center border-2 border-ink px-4 text-base font-bold text-ink transition hover:bg-ink hover:text-white"
          >
            {copied ? <IconCheck className="mr-2 text-lg" /> : <IconLink className="mr-2 text-lg" />}
            {copied ? 'Odkaz zkopírován' : 'Zkopírovat odkaz'}
          </button>
        </div>
        <p aria-live="polite" className="sr-only">
          {copied ? 'Odkaz na můj program byl zkopírován do schránky.' : ''}
        </p>
      </div>
    </section>
  )
}
