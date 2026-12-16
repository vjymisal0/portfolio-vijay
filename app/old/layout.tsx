import './legacy.css'
import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import SiteShell from './_components/site-shell'

const geist = Geist({ subsets: ['latin'], display: 'swap', variable: '--font-body' })
const mono = Geist_Mono({ subsets: ['latin'], display: 'swap', variable: '--font-mono' })

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://vijaymisal.tech'),
  title: { default: 'Vijay Misal — AI Engineer', template: '%s | Vijay Misal' },
  robots: { index: false, follow: false },
}

export default function ArchiveLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} ${mono.variable}`}>
      <body className={`${mono.className} bg-background text-foreground antialiased selection:bg-primary/30 selection:text-primary`}>
        <SiteShell>{children}</SiteShell>
      </body>
    </html>
  )
}
