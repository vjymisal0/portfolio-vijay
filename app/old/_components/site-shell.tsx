'use client'

import type { ReactNode } from 'react'
import StickyNavbar from '@/app/old/_components/sticky-navbar'
import ScrollToTop from '@/app/old/_components/scroll-to-top'
import CommandBar from '@/app/old/_components/command-bar'

export default function SiteShell({ children }: { children: ReactNode }) {
  return (
    <div className="h-screen overflow-hidden bg-background text-foreground">
      <StickyNavbar />
      <main className="h-full relative pb-16 lg:pb-12">
        {children}
        <ScrollToTop />
      </main>
      <CommandBar />
    </div>
  )
}
