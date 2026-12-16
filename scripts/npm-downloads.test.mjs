import { test } from 'node:test'
import assert from 'node:assert/strict'
import { packageDownloads, refreshPackages } from './npm-downloads.mjs'

function dailyRange(url) {
  const [, start, end, name] = url.match(/range\/(\d{4}-\d{2}-\d{2}):(\d{4}-\d{2}-\d{2})\/(.+)$/)
  const downloads = []
  for (let date = Date.parse(start); date <= Date.parse(end); date += 86400000) {
    downloads.push({ day: new Date(date).toISOString().slice(0, 10), downloads: 1 })
  }
  return { package: name, start, end, downloads }
}

test('the rolling window includes the cutoff and spans range boundaries', async () => {
  const ranges = []
  const stats = await packageDownloads('demo', '2025-01-01', '2026-07-01', url => {
    const data = dailyRange(url)
    ranges.push([data.start, data.end])
    data.downloads.at(-1).downloads = 2
    return data
  })
  assert.deepEqual(ranges, [['2025-01-01', '2026-06-24'], ['2026-06-25', '2026-07-01']])
  assert.equal(stats.monthlyDownloads, 32)
  assert.equal(stats.allTimeDownloads, 549)
})

test('new scoped packages count only days since publication', async () => {
  const stats = await packageDownloads('@user/pkg', undefined, '2026-12-15', url => {
    if (url === 'https://registry.npmjs.org/@user%2Fpkg') return { time: { created: '2026-12-13T08:00:00Z' } }
    return dailyRange(url)
  })
  assert.deepEqual(stats, { monthlyDownloads: 3, allTimeDownloads: 3, firstPublished: '2026-12-13' })
})

test('missing, duplicate and invalid daily counts are rejected', async () => {
  for (const change of [days => days.pop(), days => { days[1] = days[0] }, days => { days[0].downloads = -1 }]) {
    await assert.rejects(packageDownloads('demo', '2026-12-11', '2026-12-15', url => {
      const data = dailyRange(url)
      change(data.downloads)
      return data
    }), /Incomplete response|Invalid daily count/)
  }
})

test('a failed package preserves the entire prior snapshot and date', async () => {
  const previous = { packages: { a: { monthlyDownloads: 1 }, b: { monthlyDownloads: 2 } }, npmThrough: '2026-12-01' }
  const result = await refreshPackages(['a', 'b'], previous, name => {
    if (name === 'b') throw new Error('simulated rate limit')
    return { monthlyDownloads: 3 }
  }, async () => {})
  assert.deepEqual(result, { ...previous, failed: ['b'] })
})
