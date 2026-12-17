'use client'

import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { ArrowUpRight, Moon, Search, Sun } from 'lucide-react'
import { chatgptPost, contributions, email, github, linkedin, projects, xProfile } from '@/lib/portfolio'

export function ThemeToggle() {
  const [light, setLight] = useState(false)

  useEffect(() => {
    setLight(document.documentElement.dataset.theme === 'light')
  }, [])

  function toggle(event: React.MouseEvent<HTMLButtonElement>) {
    function applyTheme() {
      const theme = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'
      document.documentElement.dataset.theme = theme
      setLight(theme === 'light')
      try { localStorage.setItem('theme', theme) } catch { /* Storage is optional. */ }
    }

    if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      applyTheme()
      return
    }
    const bounds = event.currentTarget.getBoundingClientRect()
    const x = bounds.left + bounds.width / 2
    const y = bounds.top + bounds.height / 2
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
    const root = document.documentElement
    root.style.setProperty('--theme-origin', `${x}px ${y}px`)
    root.style.setProperty('--theme-radius', `${Math.ceil(radius)}px`)

    // Capture the new icon in the same frame as the new page colors.
    document.startViewTransition(() => flushSync(applyTheme))
  }

  return (
    <button className="theme" aria-label={`Switch to ${light ? 'dark' : 'light'} theme`} onClick={toggle}>
      {light ? <Sun size={17} fill="currentColor" /> : <Moon size={15} fill="currentColor" />}
    </button>
  )
}

const puneTime = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true,
})

export function Clock() {
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => {
    function update() { setNow(new Date()) }
    update()
    const timer = setInterval(update, 15000)
    return () => clearInterval(timer)
  }, [])
  const time = now && puneTime.format(now).toLowerCase().replace(/\s/g, '')
  return (
    <span className="location">Pune, India <span>{time || 'IST'}</span></span>
  )
}

const destinations = [
  { name: 'Work', url: '#experience' },
  { name: 'Projects', url: '#builds' },
  { name: 'Open source', url: '#oss' },
  { name: 'Developer analytics', url: '#analytics' },
  { name: 'Writing', url: '#writing' },
  { name: chatgptPost.title, url: chatgptPost.url },
  { name: 'Email Vijay', url: 'mailto:' + email },
  { name: 'GitHub', url: github },
  { name: 'X @me_vijay07', url: xProfile },
  { name: 'LinkedIn', url: linkedin },
  ...projects,
  ...contributions,
]

export function QuickLinks() {
  const input = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const matches = destinations.filter(item => item.name.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 6)

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.key !== '/' || event.ctrlKey || event.altKey || event.metaKey || event.target instanceof HTMLInputElement) return
      event.preventDefault()
      window.scrollTo(0, 0)
      input.current?.focus()
      setOpen(true)
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [])

  function close() {
    setOpen(false)
    setQuery('')
  }

  return (
    <nav className="dock" aria-label="Quick links"
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) close() }}
      onKeyDown={event => {
        if (event.key === 'Escape') {
          input.current?.focus()
          close()
          input.current?.blur()
        }
        if (!open || !['ArrowDown', 'ArrowUp'].includes(event.key)) return
        event.preventDefault()
        const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('input, .results a'))
        const next = items.indexOf(event.target as HTMLElement) + (event.key === 'ArrowDown' ? 1 : -1)
        items[(next + items.length) % items.length].focus()
      }}>
      <Search size={15} />
      <input ref={input} aria-label="Search portfolio" placeholder="Search" value={query}
        onFocus={() => setOpen(true)} onClick={() => setOpen(true)}
        onChange={event => { setQuery(event.target.value); setOpen(true) }}
        onKeyDown={event => {
          if (event.key === 'Enter' && matches.length) {
            event.currentTarget.closest('nav')?.querySelector<HTMLAnchorElement>('.results a')?.click()
            input.current?.blur()
          }
        }} />
      {open && <div className="results">
        {matches.map(({ name, url }) => (
          <a href={url} key={url} onClick={close}>{name}<ArrowUpRight size={14} /></a>
        ))}
        {!matches.length && <p role="status">No matches</p>}
      </div>}
      <kbd>/</kbd>
    </nav>
  )
}
