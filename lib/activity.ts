import { npmThrough, packages } from './data'

type Calendar = Record<string, number[]>

async function getCalendar(): Promise<Calendar> {
  const response = await fetch('https://github-contributions-api.jogruber.de/v4/vjymisal0?y=all', {
    next: { revalidate: 21600 },
    signal: AbortSignal.timeout(4000),
  })
  if (!response.ok) throw new Error(`Calendar HTTP ${response.status}`)

  const { contributions: days } = await response.json()
  if (!Array.isArray(days) || !days.length) throw new Error('Missing calendar days')

  const today = new Date().toISOString().slice(0, 10)
  const calendar: Calendar = {}
  // Keep only counts by day of year. Do not send the API payload to the browser.
  for (const { date, count } of days) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isSafeInteger(count) || count < 0) {
      throw new Error('Invalid contribution day')
    }
    if (date > today) continue
    const year = date.slice(0, 4)
    const index = (Date.parse(date) - Date.UTC(Number(year), 0, 1)) / 86400000
    calendar[year] ??= []
    calendar[year][index] = count
  }
  return calendar
}

export async function getActivity() {
  const calendar = await getCalendar().catch(error => {
    console.warn('GitHub calendar unavailable.', error)
    return {}
  })
  return {
    calendar,
    npmThrough,
    downloads: packages.map(({ name, npm, monthlyDownloads, allTimeDownloads }) => ({
      name, url: npm, month: monthlyDownloads, total: allTimeDownloads,
    })),
  }
}

export type Activity = Awaited<ReturnType<typeof getActivity>>
