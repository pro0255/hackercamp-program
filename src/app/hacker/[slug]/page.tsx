import Link from 'next/link'
import { notFound } from 'next/navigation'
import EventTeaser from '@/components/EventTeaser'
import SiteFooter from '@/components/SiteFooter'
import SiteHeader from '@/components/SiteHeader'
import { peopleIndex } from '@/lib/program'
import { loadProgram } from '@/lib/source'

export const dynamic = 'force-dynamic'

async function find(slug: string) {
  const { events } = await loadProgram()
  return peopleIndex(events).get(slug) ?? null
}

export async function generateMetadata({ params }: PageProps<'/hacker/[slug]'>) {
  const { slug } = await params
  const person = await find(slug)
  if (!person) return { title: 'Hacker nenalezen – program Hacker Campu' }
  return {
    title: `${person.name} – program Hacker Campu`,
    description: `${person.events.length}× v programu Hacker Campu.`,
  }
}

/** Vsechno, co jeden clovek na campu dela - napric dny a stagemi. */
export default async function HackerPage({ params }: PageProps<'/hacker/[slug]'>) {
  const { slug } = await params
  const person = await find(slug)
  if (!person) notFound()

  return (
    <>
      <SiteHeader back={{ href: '/', label: 'Zpět na program' }} />

      <div className="mx-auto w-full max-w-3xl px-4 pb-16 pt-6 sm:px-6">
        <div className="hc-bar">
          <h1 className="mt-4 text-3xl font-bold text-ink sm:text-4xl">{person.name}</h1>
          <p className="mt-2 text-base text-body">
            {person.events.length}× v programu
            {person.handle && (
              <>
                {' · '}
                <span className="bg-chip px-1 text-hc-link">{person.handle}</span>
              </>
            )}
          </p>
        </div>

        <ul className="mt-6 space-y-2">
          {person.events.map((e) => (
            <li key={e.id}>
              <EventTeaser event={e} showDay />
            </li>
          ))}
        </ul>

        <Link
          href="/"
          className="mt-8 inline-flex min-h-12 items-center border-2 border-ink px-4 text-base font-bold text-ink transition hover:bg-ink hover:text-white"
        >
          Celý program
        </Link>
      </div>

      <SiteFooter />
    </>
  )
}
