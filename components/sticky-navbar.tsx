'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Search } from 'lucide-react'
import { sectionForPath, sections } from '@/lib/sections'
import { OPEN_COMMAND_BAR } from './command-bar'

export default function StickyNavbar() {
  const activeId = sectionForPath(usePathname()).id
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-border bg-background/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-3 sm:h-20 sm:px-8">
        <Link
          href="/"
          className="flex items-center font-body text-2xl font-black tracking-[-0.09em] sm:text-3xl"
          aria-label="Vijay Misal home"
        >
          VM<span className="text-[#f0531c]">.</span>
        </Link>
        <nav
          aria-label="Main navigation"
          className="flex items-center gap-3 font-body text-xs font-medium sm:gap-7 sm:text-sm lg:gap-10"
        >
          {sections.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              aria-current={activeId === item.id ? 'page' : undefined}
              className="relative py-3 text-muted-foreground hover:text-primary aria-[current]:text-foreground aria-[current]:after:absolute aria-[current]:after:inset-x-0 aria-[current]:after:bottom-1 aria-[current]:after:h-0.5 aria-[current]:after:bg-[#fa5015]"
            >
              <span className="sm:hidden">{item.short}</span>
              <span className="hidden sm:inline">{item.label}</span>
            </Link>
          ))}
        </nav>
        <button
          aria-label="Open command bar"
          onClick={() => window.dispatchEvent(new Event(OPEN_COMMAND_BAR))}
          className="flex items-center gap-3 rounded-lg border-border p-2 text-xs hover:text-primary sm:border sm:px-3"
        >
          <Search size={16} />
          <kbd className="hidden sm:inline">Ctrl K</kbd>
        </button>
      </div>
    </header>
  )
}
