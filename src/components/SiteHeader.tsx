'use client'

import Image from 'next/image'
import Link from 'next/link'
import { setPrefs, type TextScale } from '@/lib/ui-prefs'
import { usePrefs } from './PrefsProvider'
import { IconContrast } from './icons'

const SCALES: { value: TextScale; label: string; title: string }[] = [
  { value: 1, label: 'A', title: 'Základní velikost textu' },
  { value: 1.25, label: 'A+', title: 'Větší text (125 %)' },
  { value: 1.5, label: 'A++', title: 'Největší text (150 %)' },
]

export default function SiteHeader({ back }: { back?: { href: string; label: string } }) {
  const { scale, contrast } = usePrefs()

  return (
    <header className="sticky top-0 z-50 border-b-2 border-line bg-surface">
      <div className="mx-auto flex max-w-[90rem] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/" className="shrink-0" aria-label="Program Hacker Campu – úvod">
            <Image
              src="/hackercamp-logo.svg"
              alt="Hacker Camp"
              width={266}
              height={54}
              className="h-8 w-auto sm:h-10"
              priority
            />
          </Link>
          {back ? (
            <Link href={back.href} className="truncate text-sm font-bold text-hc-link underline">
              {back.label}
            </Link>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <fieldset className="flex items-center gap-1">
            <legend className="sr-only">Velikost textu</legend>
            {SCALES.map((s) => (
              <button
                key={s.value}
                type="button"
                onClick={() => setPrefs({ scale: s.value })}
                aria-pressed={scale === s.value}
                title={s.title}
                className={`min-h-11 min-w-11 border-2 px-2 text-sm font-bold transition ${
                  scale === s.value ? 'border-ink bg-ink text-white' : 'border-line text-body hover:bg-chip'
                }`}
              >
                {s.label}
                <span className="sr-only"> {s.title}</span>
              </button>
            ))}
          </fieldset>

          <button
            type="button"
            onClick={() => setPrefs({ contrast: !contrast })}
            aria-pressed={contrast}
            className={`flex min-h-11 items-center border-2 px-3 text-sm font-bold transition ${
              contrast ? 'border-ink bg-ink text-white' : 'border-line text-body hover:bg-chip'
            }`}
          >
            <IconContrast className="mr-2 text-lg" />
            Kontrast
          </button>
        </div>
      </div>
    </header>
  )
}
