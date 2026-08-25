import Image from 'next/image'
import Link from 'next/link'
import UploadForm from '@/components/UploadForm'
import { loadProgram, UPLOAD_FILE } from '@/lib/source'

export const dynamic = 'force-dynamic'

export default async function Admin() {
  const { events, source, error } = await loadProgram()

  const rows: [string, string][] = [
    ['PROGRAM_XLSX_PATH', process.env.PROGRAM_XLSX_PATH || '— nenastaveno'],
    ['PROGRAM_XLSX_URL', process.env.PROGRAM_XLSX_URL || '— nenastaveno'],
    ['Nahraný soubor', UPLOAD_FILE],
  ]

  return (
    <>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-3">
          <Image src="/hackercamp-logo.svg" alt="Hacker Camp" width={266} height={54} className="h-8 w-auto" priority />
          <Link href="/" className="text-sm font-bold text-hc-link hover:underline">
            ← Program
          </Link>
        </div>
      </header>

      <div className="mx-auto w-full max-w-3xl px-6 py-10">
        <div className="hc-bar">
          <h1 className="mt-4 text-3xl font-bold text-ink">Zdroj programu</h1>
        </div>

        <div className="hc-card mt-6 border-l-4 border-l-hc-blue p-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted">Aktivní zdroj</h2>
          <p className="mt-2 break-all text-sm text-ink">{source.label}</p>
          <p className="mt-1 text-xs">
            {error ? (
              <span className="text-hc-red">{error}</span>
            ) : (
              <span className="text-muted">
                {events.length} položek
                {source.updatedAt && ` · aktualizováno ${new Date(source.updatedAt).toLocaleString('cs-CZ')}`}
              </span>
            )}
          </p>
        </div>

        <UploadForm />

        <div className="mt-10">
          <h2 className="hc-gradient-text text-xl font-bold">Priorita zdrojů</h2>
          <p className="mt-2 text-[13px] leading-relaxed text-body">
            Bere se první dostupný: soubor na disku (i připojeném externím / síťovém) → externí odkaz → ručně nahraný
            soubor. Nastav proměnné v <code className="bg-chip px-1 text-hc-link">.env.local</code>.
          </p>
          <dl className="mt-4 space-y-2 text-[13px]">
            {rows.map(([k, v]) => (
              <div key={k} className="hc-card flex flex-col gap-0.5 p-3 sm:flex-row sm:gap-3">
                <dt className="shrink-0 font-bold text-ink">{k}</dt>
                <dd className="break-all text-body">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </>
  )
}
