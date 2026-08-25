import Link from 'next/link'
import EventTeaser from '@/components/EventTeaser'
import SiteFooter from '@/components/SiteFooter'
import SiteHeader from '@/components/SiteHeader'
import { campDateRange } from '@/lib/program'
import { loadProgram } from '@/lib/source'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Můj program – Hacker Camp' }

/** Nasdileny vyber polozek (?ids=a,b,c) - prijemce vidi, na co ten druhy jde. */
export default async function SharedPlan({ searchParams }: PageProps<'/muj-program'>) {
  const { ids } = await searchParams
  const wanted = new Set(String(ids ?? '').split(',').filter(Boolean))
  const { events } = await loadProgram()
  const picked = events.filter((e) => wanted.has(e.id))

  return (
    <>
      <SiteHeader back={{ href: '/', label: 'Celý program' }} />

      <div className="mx-auto w-full max-w-3xl px-4 pb-16 pt-6 sm:px-6">
        <div className="hc-bar">
          <h1 className="mt-4 text-3xl font-bold text-ink sm:text-4xl">Sdílený program</h1>
          <p className="mt-2 text-base text-body">
            {picked.length > 0
              ? `${picked.length} položek na Hacker Campu, ${campDateRange()}.`
              : 'Tenhle odkaz neobsahuje žádné položky z aktuálního programu.'}
          </p>
        </div>

        {picked.length > 0 && (
          <>
            <ul className="mt-6 space-y-2">
              {picked.map((e) => (
                <li key={e.id}>
                  <EventTeaser event={e} showDay />
                </li>
              ))}
            </ul>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/"
                className="flex min-h-12 items-center border-2 border-ink px-4 text-base font-bold text-ink transition hover:bg-ink hover:text-white"
              >
                Postavit si vlastní
              </Link>
            </div>
          </>
        )}
      </div>

      <SiteFooter />
    </>
  )
}
