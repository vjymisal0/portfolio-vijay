import { setTimeout as wait } from 'node:timers/promises'

const day = 86400000
const iso = ms => new Date(ms).toISOString().slice(0, 10)
export const through = iso(Date.now() - day)

async function request(url) {
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(url, { signal: AbortSignal.timeout(20000) })
    if (response.ok) return response.json()
    if (attempt >= 3 || (response.status !== 429 && response.status < 500)) {
      throw new Error(`npm HTTP ${response.status}`)
    }
    const seconds = Number(response.headers.get('retry-after')) || 0
    await wait(Math.max(seconds * 1000, 5000 * 2 ** attempt))
  }
}

// Use a single series for both totals so they always cover the same final day.
// The npm API accepts at most 18 months per range, inclusive of both endpoints.
export async function packageDownloads(name, published, end = through, read = request) {
  const path = name.replace('/', '%2F')
  if (!published) {
    const metadata = await read(`https://registry.npmjs.org/${path}`)
    published = metadata.time?.created?.slice(0, 10)
  }
  const first = Date.parse(published)
  const last = Date.parse(end)
  if (!Number.isFinite(first) || !Number.isFinite(last) || first > last) {
    throw new Error(`Invalid npm reporting period for ${name}`)
  }
  let monthlyDownloads = 0
  let allTimeDownloads = 0
  for (let start = first; start <= last; start += 540 * day) {
    const stop = Math.min(start + 539 * day, last)
    const range = `${iso(start)}:${iso(stop)}`
    const result = await read(`https://api.npmjs.org/downloads/range/${range}/${name}`)
    if (result.package !== name || result.start !== iso(start) || result.end !== iso(stop) ||
        !Array.isArray(result.downloads) || result.downloads.length !== (stop - start) / day + 1) {
      throw new Error(`Incomplete response for ${name} (${range})`)
    }
    for (const [index, entry] of result.downloads.entries()) {
      const date = start + index * day
      if (entry.day !== iso(date) || !Number.isSafeInteger(entry.downloads) || entry.downloads < 0) {
        throw new Error(`Invalid daily count for ${name} on ${iso(date)}`)
      }
      allTimeDownloads += entry.downloads
      if (date >= last - 29 * day) monthlyDownloads += entry.downloads
    }
  }
  return { monthlyDownloads, firstPublished: published, allTimeDownloads }
}

export async function refreshPackages(names, previous, get = packageDownloads, pause = wait) {
  const packages = {}
  const failed = []
  for (const [index, name] of names.entries()) {
    if (index) await pause(3100)
    try {
      packages[name] = await get(name, previous.packages[name]?.firstPublished)
    } catch (error) {
      failed.push(name)
      console.warn(`[warn] npm ${name}: ${error.message}`)
    }
  }
  if (failed.length) {
    if (!Object.keys(previous.packages).length) throw new Error('No complete npm snapshot available')
    return { packages: previous.packages, npmThrough: previous.npmThrough, failed }
  }
  return { packages, npmThrough: through, failed }
}
