'use server'

import { npmThrough, packages } from '@/lib/data'
import { firstPublishedDate } from '@/app/old/_lib/dates'

export type DailyDownloads = { day: string; downloads: number }

type RangeResponse = { downloads: { day: string; downloads: number }[] }

const opts = { next: { revalidate: 21600 } } // 6 hours
const day = (d: Date) => d.toISOString().slice(0, 10)

// npm caps one range/point query at 18 months, so longer spans are split
// into consecutive chunks.
function rangeChunks(start: string, end: string) {
  const out: string[] = []
  for (let from = Date.parse(start); from <= Date.parse(end); from += 540 * 864e5) {
    out.push(`${day(new Date(from))}:${day(new Date(Math.min(from + 539 * 864e5, Date.parse(end))))}`)
  }
  return out
}

// The bulk endpoint rejects scoped names, so those are fetched one by one.
// Returns one response per package (bulk responses are keyed by name, except
// for a single-package query, which returns the body directly).
async function fetchPerPackage(range: string, names: string[]) {
  const unscoped = names.filter((n) => !n.startsWith('@'))
  const scoped = names.filter((n) => n.startsWith('@'))
  const out: RangeResponse[] = []
  if (unscoped.length) {
    const res = await fetch(`https://api.npmjs.org/downloads/range/${range}/${unscoped.join(',')}`, opts)
    if (!res.ok) throw new Error(`npm responded ${res.status}`)
    const data = await res.json()
    if (unscoped.length === 1) out.push(data)
    else for (const n of unscoped) out.push(data[n])
  }
  for (const n of scoped) {
    const res = await fetch(`https://api.npmjs.org/downloads/range/${range}/${n}`, opts)
    if (!res.ok) throw new Error("npm daily data unavailable")
    out.push(await res.json())
  }
  return out
}

export async function getNpmDailyDownloads() {
  const names = packages.map(p => p.name)
  try {
    const byDay = new Map<string, number>()
    for (const range of rangeChunks(firstPublishedDate, npmThrough)) {
      for (const s of await fetchPerPackage(range, names)) {
        for (const d of s.downloads) byDay.set(d.day, (byDay.get(d.day) ?? 0) + d.downloads)
      }
    }

    const days: DailyDownloads[] = Array.from(byDay, ([day, downloads]) => ({ day, downloads }))
      .sort((a, b) => a.day.localeCompare(b.day))

    return { success: true, days }
  } catch (error) {
    console.error('npm downloads error:', error)
    return { success: false, days: [] as DailyDownloads[] }
  }
}
