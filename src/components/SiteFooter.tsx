import { campDateRange } from '@/lib/program'
import { IconExternal } from './icons'

const LINKS = [
  { href: 'https://www.hackercamp.cz/', label: 'hackercamp.cz' },
  { href: 'https://www.hackercamp.cz/faq/', label: 'FAQ' },
  { href: 'https://www.hackercamp.cz/registrace/', label: 'Registrace' },
  { href: 'https://hackercampworkspace.slack.com/', label: 'Slack workspace' },
]

export default function SiteFooter() {
  return (
    <footer className="mt-16 border-t-2 border-line bg-surface">
      <div className="mx-auto max-w-[90rem] px-4 py-8 sm:px-6">
        <nav aria-label="Odkazy na Hacker Camp">
          <ul className="flex flex-wrap gap-x-6 gap-y-3">
            {LINKS.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 text-base font-bold text-hc-link underline"
                >
                  {l.label}
                  <IconExternal className="text-base" />
                  <span className="sr-only">(otevře se v novém okně)</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <p className="mt-4 text-sm text-muted">
          Program Hacker Campu · {campDateRange()} · časy a témata se během campu mění, koukni sem znovu.
        </p>
      </div>
    </footer>
  )
}
