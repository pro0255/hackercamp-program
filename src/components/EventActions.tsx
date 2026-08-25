'use client'

import { useState, useSyncExternalStore } from 'react'
import { Event } from '@/lib/program'
import { getServerSnapshot, getSnapshot, subscribe, toggleFavorite } from '@/lib/favorites'
import FavoriteButton from './FavoriteButton'
import { IconCheck, IconExternal, IconLink } from './icons'

/** Akce u polozky: odlozit k sobe, poslat dal, Slack vlakno. */
export default function EventActions({ event }: { event: Event }) {
  const favorites = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  const [copied, setCopied] = useState(false)

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 3000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="mt-8">
      <div className="flex flex-wrap gap-3">
        <FavoriteButton
          id={event.id}
          title={event.title}
          active={favorites.has(event.id)}
          onToggle={toggleFavorite}
          full
        />
        <button
          type="button"
          onClick={copyLink}
          className="flex min-h-12 items-center border-2 border-ink px-4 text-base font-bold text-ink transition hover:bg-ink hover:text-white"
        >
          {copied ? <IconCheck className="mr-2 text-lg" /> : <IconLink className="mr-2 text-lg" />}
          {copied ? 'Odkaz zkopírován' : 'Zkopírovat odkaz'}
        </button>
        {event.slackUrl && (
          <a
            href={event.slackUrl}
            target="_blank"
            rel="noreferrer"
            className="flex min-h-12 items-center border-2 border-line px-4 text-base font-bold text-body transition hover:bg-chip"
          >
            Vlákno na Slacku <IconExternal className="ml-2 text-lg" />
          </a>
        )}
      </div>
      <p aria-live="polite" className="sr-only">
        {copied ? 'Odkaz zkopírován do schránky.' : ''}
      </p>
    </div>
  )
}
