import Image from 'next/image'
import Link from 'next/link'
import RefreshButton from '@/components/RefreshButton'
import { CACHE_TTL, loadProgram } from '@/lib/source'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Zdroj programu – Hacker Camp' }

/** Adminska stranka: presny odkaz na zdrojovy soubor a rucni obnoveni cache. */
export default async function Admin() {
  const { events, source, error } = await loadProgram()

  return (
    <>
      <header className="border-b-2 border-line bg-surface">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-3">
          <Image src="/hackercamp-logo.svg" alt="Hacker Camp" width={266} height={54} className="h-8 w-auto" priority />
          <Link href="/" className="text-sm font-bold text-hc-link underline">
            ← Program
          </Link>
        </div>
      </header>

      <div className="mx-auto w-full max-w-3xl px-6 py-10">
        <div className="hc-bar">
          <h1 className="mt-4 text-3xl font-bold text-ink">Zdroj programu</h1>
        </div>

        <div className="hc-card mt-6 border-l-4 border-l-hc-blue p-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted">Soubor s programem</h2>
          <p className="mt-2 break-all text-sm text-ink">
            {source.origin === 'none' ? '— žádný zdroj není nastavený' : source.label}
          </p>
          <p className="mt-1 text-sm">
            {error ? (
              <span className="font-bold text-hc-alert">{error}</span>
            ) : (
              <span className="text-muted">{events.length} položek</span>
            )}
          </p>
        </div>

        <p className="mt-6 text-base leading-relaxed text-body">
          Program se čte přímo z tohoto souboru — novou verzi nahraješ přepsáním souboru na Google Drivu
          (stejný soubor, stejný odkaz). Stažená kopie se drží {Math.round(CACHE_TTL / 60)} min, takže změna
          se sama projeví nejpozději za tu dobu. Tlačítkem ji načteš hned.
        </p>

        <RefreshButton />

        <p className="mt-8 text-sm text-muted">
          Odkaz na soubor se nastavuje proměnnou <code className="bg-chip px-1 text-hc-link">PROGRAM_XLSX_URL</code>{' '}
          (lokálně jde použít i <code className="bg-chip px-1 text-hc-link">PROGRAM_XLSX_PATH</code> na soubor na disku).
        </p>
      </div>
    </>
  )
}
