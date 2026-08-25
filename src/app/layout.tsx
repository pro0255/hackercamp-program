import type { Metadata } from 'next'
import { PT_Mono } from 'next/font/google'
import PrefsProvider from '@/components/PrefsProvider'
import './globals.css'

const ptMono = PT_Mono({ variable: '--font-pt-mono', subsets: ['latin', 'latin-ext'], weight: '400' })

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  // nechavame uzivateli moznost si stranku zvetsit prsty
  maximumScale: 5,
}

export const metadata: Metadata = {
  title: 'Program – Hacker Camp 2026',
  description: 'Kdy se co děje a na které stagi. 27.–30. srpna 2026.',
  icons: { icon: '/icon.svg' },
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="cs" className={`${ptMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <a
          href="#program"
          className="skip-link absolute left-2 top-2 z-[100] border-2 border-ink bg-surface px-3 py-2 text-sm font-bold text-ink"
        >
          Přeskočit na program
        </a>
        <PrefsProvider />
        {children}
      </body>
    </html>
  )
}
