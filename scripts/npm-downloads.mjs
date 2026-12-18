import { setTimeout as wait } from 'node:timers/promises'

const day = 86400000
const iso = ms => new Date(ms).toISOString().slice(0, 10)
export const through = iso(Date.now() - day)
const registry = 'https://registry.npmjs.org'
const account = 'vjymisal0'

async function request(url) {
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(url, { signal: AbortSignal.timeout(20000) })
    if (response.ok) return response.json()
    if (attempt >= 3 || (response.status !== 429 && response.status < 500)) {
      throw Object.assign(new Error(`npm HTTP ${response.status}`), { status: response.status })
    }
    const seconds = Number(response.headers.get('retry-after')) || 0
    await wait(Math.max(seconds * 1000, 5000 * 2 ** attempt))
  }
}

// Use a single series for both totals so they always cover the same final day.
// The npm API accepts at most 18 months per range, inclusive of both endpoints.
export async function packageDownloads(name, published, end = through, read = request) {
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

// The public account list also contains deprecated names and, occasionally,
// names without a published version. Check the current release of each package.
export async function discoverPackages(previous, read = request) {
  const listing = await read(`${registry}/-/user/${account}/package`)
  const names = Object.keys(listing).filter(name => listing[name] === 'write')
  if (!names.length) throw new Error('Empty npm account listing')
  const active = []
  // Preserve ordering and recheck prior entries if the listing is incomplete.
  for (const name of new Set([...Object.keys(previous), ...names.sort()])) {
    if (!/^(?:@[a-z0-9._-]+\/)?[a-z0-9][a-z0-9._-]*$/i.test(name)) throw new Error('Invalid npm package name')
    let data
    try {
      data = await read(`${registry}/${name.replace('/', '%2F')}`)
    } catch (error) {
      // Require both the listing and registry to agree before dropping a saved package.
      if (error.status === 404 && (!Object.hasOwn(previous, name) || !Object.hasOwn(listing, name))) continue
      throw error
    }
    const latest = data.versions?.[data['dist-tags']?.latest]
    const published = data.time?.created?.slice(0, 10)
    if (data.name !== name || !latest || !Array.isArray(data.maintainers) || !Number.isFinite(Date.parse(published))) {
      throw new Error(`Incomplete registry metadata for ${name}`)
    }
    if (latest.deprecated || !data.maintainers.some(m => m.name === account)) continue
    // New publications enter the totals after their first complete UTC day.
    if (published > through) continue
    const repo = data.repository?.url?.match(/^(?:git\+)?https:\/\/github\.com\/([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/i)?.[1]
    active.push({ name, published, description: latest.description ?? '', repo })
  }
  if (!active.length) throw new Error('No active npm packages found')
  return active
}

export async function refreshPackages(previous, read = request, pause = wait) {
  const packages = {}
  const failed = []
  let active
  try {
    active = await discoverPackages(previous.packages, read)
  } catch (error) {
    console.warn(`[warn] npm discovery: ${error.message}`)
    failed.push('discovery')
    active = []
  }
  for (const [index, { name, published, description, repo }] of active.entries()) {
    if (index) await pause(3100)
    try {
      const counts = await packageDownloads(name, published, through, read)
      packages[name] = { ...counts, description, repo }
    } catch (error) {
      if (error.status === 404 && !Object.hasOwn(previous.packages, name)) {
        console.warn(`[warn] npm ${name}: awaiting first download report`)
        continue
      }
      failed.push(name)
      console.warn(`[warn] npm ${name}: ${error.message}`)
    }
  }
  if (!failed.length && !Object.keys(packages).length) throw new Error('No npm download reports available')
  if (failed.length) {
    if (!Object.keys(previous.packages).length) throw new Error('No complete npm snapshot available')
    return { packages: previous.packages, npmThrough: previous.npmThrough, failed }
  }
  return { packages, npmThrough: through, failed }
}
