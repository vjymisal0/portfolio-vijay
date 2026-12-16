'use client'

import { useState, type CSSProperties } from 'react'
import { ChevronDown } from 'lucide-react'
import { FaGithub, FaNpm } from 'react-icons/fa'
import type { Activity } from '@/lib/activity'

const number = new Intl.NumberFormat('en-US')
const dayLabel = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const monthLabel = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' })
const updatedLabel = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

function level(count: number) {
  if (!count) return 0
  if (count < 5) return 1
  if (count < 15) return 2
  return count < 30 ? 3 : 4
}

function Calendar({ calendar }: { calendar: Record<string, number[]> }) {
  const years = Object.keys(calendar).sort().reverse()
  const [year, setYear] = useState(years[0])
  const [selection, setSelection] = useState<number | null>(null)
  if (!year) return <p>GitHub calendar unavailable.</p>
  const days = calendar[year]
  const start = Date.UTC(Number(year), 0, 1)
  const date = (index: number) => new Date(start + index * 86400000)
  const offset = date(0).getUTCDay()
  const july = (Date.UTC(Number(year), 6, 1) - start) / 86400000
  const julyOffset = date(july).getUTCDay()
  const columns = Math.max(53, Math.ceil((days.length + offset) / 7))
  function position(index: number, row: number) {
    const week = Math.floor((index + offset) / 7)
    const mobileDay = index >= july ? index - july + julyOffset : index + offset
    return {
      '--week': week + 1, '--row': row,
      '--mobile-week': Math.floor(mobileDay / 7) + 1, '--mobile-row': row + (index >= july ? 8 : 0),
    } as CSSProperties
  }
  const total = days.reduce((sum, count) => sum + count, 0)
  const label = (i: number) => `${dayLabel.format(date(i))} · ${days[i]} contribution${days[i] === 1 ? '' : 's'}`
  const current = selection ?? days.length - 1

  return (
    <div>
      <div className="metric">
        <p><strong>{number.format(total)}</strong> contributions</p>
        <select aria-label="Contribution year" value={year} onChange={event => {
          setYear(event.target.value)
          setSelection(null)
        }}>
          {years.map(value => <option key={value}>{value}</option>)}
        </select>
      </div>
      <div className="calendar-grid" role="slider" tabIndex={0} style={{ '--weeks': columns } as CSSProperties}
        aria-label="GitHub activity by day" aria-valuemin={0} aria-valuemax={days.length - 1}
        aria-valuenow={current} aria-valuetext={label(current)}
        onKeyDown={event => {
          const moves: Record<string, number> = {
            ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7, Home: -days.length, End: days.length,
          }
          if (!(event.key in moves)) return
          event.preventDefault()
          setSelection(Math.min(days.length - 1, Math.max(0, current + moves[event.key])))
        }}
        onPointerLeave={event => { if (event.pointerType === 'mouse') setSelection(null) }}
        onBlur={() => setSelection(null)}
      >
        {Array.from({ length: 12 }, (_, month) => {
          const first = (Date.UTC(Number(year), month, 1) - start) / 86400000
          return <span className="month" key={month} style={position(first, 1)}>{monthLabel.format(date(first))}</span>
        })}
        {days.map((count, i) => (
          <span key={i} data-level={level(count)} data-selected={selection === i}
            style={position(i, (i + offset) % 7 + 2)}
            onPointerEnter={() => setSelection(i)} onClick={() => setSelection(i)} />
        ))}
      </div>
      <div className="legend">
        <span>{selection === null ? `${days.filter(Boolean).length} active days` : label(selection)}</span>
        <span>Less {[0, 1, 2, 3, 4].map(n => <i key={n} data-level={n} />)} More</span>
      </div>
    </div>
  )
}

function Packages({ items }: { items: Activity['downloads'] }) {
  const [period, setPeriod] = useState<'month' | 'total'>('month')
  const [all, setAll] = useState(false)
  const sorted = [...items].sort((a, b) => b[period] - a[period])
  const total = sorted.reduce((n, item) => n + item[period], 0)
  const max = sorted[0]?.[period] || 1

  return (
    <>
      <div className="metric">
        <p><strong>{number.format(total)}</strong> downloads</p>
        <select aria-label="Download period" value={period} onChange={event => setPeriod(event.target.value === 'total' ? 'total' : 'month')}>
          <option value="month">Last 30 days</option>
          <option value="total">All time</option>
        </select>
      </div>
      <ul className="ranking" id="packages">
        {sorted.slice(0, all ? sorted.length : 5).map(item => (
          <li key={item.name}>
            <a href={item.url}>{item.name}</a>
            <span className="track"><span style={{ width: `${item[period] * 100 / max}%` }} /></span>
            <span>{number.format(item[period])}</span>
          </li>
        ))}
      </ul>
      <button className="expand" aria-controls="packages" aria-expanded={all} onClick={() => setAll(!all)}>
        {all ? 'Show top five' : `All ${items.length} packages`} <ChevronDown size={14} />
      </button>
    </>
  )
}

export default function DeveloperAnalytics({ calendar, downloads, npmThrough }: Activity) {
  const [npm, setNpm] = useState(false)
  return (
    <section id="analytics" aria-label="Developer analytics">
      <div className="section-heading">
        <h2><span>Developer analytics</span></h2>
        <div className="length" role="group" aria-label="Analytics source">
          <button aria-pressed={!npm} onClick={() => setNpm(false)}><FaGithub />GitHub</button>
          <button aria-pressed={npm} onClick={() => setNpm(true)}><FaNpm size={17} />npm</button>
        </div>
      </div>
      {npm ? <>
        <Packages items={downloads} />
        <p className="as-of">npm downloads through {updatedLabel.format(new Date(npmThrough))}</p>
      </> : <Calendar calendar={calendar} />}
    </section>
  )
}
