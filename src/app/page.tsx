import ProgramView from '@/components/ProgramView'
import SiteFooter from '@/components/SiteFooter'
import SiteHeader from '@/components/SiteHeader'
import { loadProgram } from '@/lib/source'

export const dynamic = 'force-dynamic'

export default async function Home() {
  const { events, error } = await loadProgram()

  if (error) {
    return (
      <>
        <SiteHeader />
        <div className="mx-auto max-w-xl px-6 py-24 text-center">
          <h1 className="text-2xl font-bold text-ink">Program není načtený</h1>
          <p className="mt-4 text-base leading-relaxed text-body">{error}</p>
          <p className="mt-6 text-base text-muted">Program nahrává crew — napiš na Slacku.</p>
        </div>
        <SiteFooter />
      </>
    )
  }

  return (
    <>
      <SiteHeader />
      <ProgramView events={events} />
      <SiteFooter />
    </>
  )
}
