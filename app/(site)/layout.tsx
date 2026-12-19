import '../globals.css'
import Clarity from '@/components/clarity'
import { xProfile } from '@/lib/portfolio'
import { Geist, Geist_Mono } from 'next/font/google'
import type { Metadata } from 'next'

const geist = Geist({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-body',
})

const mono = Geist_Mono({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-mono',
})

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://vijaymisal.tech'
const buildRef = (process.env.COMMIT_REF ?? process.env.VERCEL_GIT_COMMIT_SHA ?? 'local').slice(0, 7)

const title = 'Vijay Misal — AI Engineer'
const description = 'AI engineer at Loopr AI in Pune, India. Computer vision projects, work experience and open-source contributions.'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  authors: [{ name: 'Vijay Misal', url: siteUrl }],
  alternates: { canonical: '/' },
  openGraph: { type: 'website', url: siteUrl, title, description, siteName: 'Vijay Misal' },
  twitter: { card: 'summary_large_image', title, description },
  other: { build: buildRef },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const personSchema = {
    "@context": "https://schema.org",
    "@type": "Person",
    "name": "Vijay Misal",
    "url": siteUrl,
    "jobTitle": "AI Engineer",
    "worksFor": { "@type": "Organization", "name": "Loopr AI" },
    "address": { "@type": "PostalAddress", "addressLocality": "Pune", "addressCountry": "IN" },
    "alumniOf": [
      { "@type": "CollegeOrUniversity", "name": "Vishwakarma Institute of Information Technology" },
      { "@type": "CollegeOrUniversity", "name": "Government Polytechnic, Solapur" }
    ],
    "description": description,
    "sameAs": [
      xProfile,
      "https://github.com/vjymisal0",
      "https://www.linkedin.com/in/vijaymisal/",
      "https://www.npmjs.com/~vjymisal0"
    ],
    "knowsAbout": [
      "React",
      "Node.js",
      "NestJS",
      "TypeScript",
      "Python",
      "Go",
      "Rust",
      "Full-Stack Development",
      "Open Source Software",
      "Workflow Automation"
    ]
  }

  return (
    <html lang="en" suppressHydrationWarning className={`${geist.variable} ${mono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try { if (localStorage.getItem('theme') === 'light') document.documentElement.dataset.theme = 'light' } catch {}` }} />
      </head>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personSchema).replace(/</g, '\\u003c') }} />
        {children}
        <Clarity />
      </body>
    </html>
  )
}
