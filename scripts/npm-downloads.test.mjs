import { test } from 'node:test'
import assert from 'node:assert/strict'
import { packageDownloads, refreshPackages, through } from './npm-downloads.mjs'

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
  const stats = await packageDownloads('@user/pkg', '2026-12-13', '2026-12-15', dailyRange)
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

function registry(names, releases = {}) {
  return url => {
    if (url === 'https://registry.npmjs.org/-/user/vjymisal0/package') {
      return Object.fromEntries(names.map(name => [name, 'write']))
    }
    if (url.includes('/downloads/')) return dailyRange(url)
    const name = decodeURIComponent(url.split('/').at(-1))
    return {
      name, maintainers: [{ name: 'vjymisal0' }], time: { created: through },
      'dist-tags': { latest: '1.0.0' }, versions: { '1.0.0': { description: 'New module' } },
      repository: { url: 'git+https://github.com/vjymisal0/demo.git' },
      ...releases[name],
    }
  }
}

test('discovers new public packages, rechecks missing names and skips inactive or pending releases', async () => {
  const previous = { packages: { existing: {}, deprecated: {} } }
  const read = registry(['@user/pkg', 'other', 'today', 'missing', 'deprecated'], {
    deprecated: { versions: { '1.0.0': { deprecated: 'moved' } } },
    other: { maintainers: [{ name: 'other' }] },
    today: { time: { created: '2099-01-01' } },
  })
  const result = await refreshPackages(previous, url => {
    if (url.endsWith('/missing')) throw Object.assign(new Error('not found'), { status: 404 })
    return read(url)
  }, async () => {})
  assert.deepEqual(result.failed, [])
  assert.deepEqual(Object.keys(result.packages), ['existing', '@user/pkg'])
  assert.deepEqual(result.packages['@user/pkg'], {
    monthlyDownloads: 1, allTimeDownloads: 1, firstPublished: through,
    description: 'New module', repo: 'vjymisal0/demo',
  })
})

test('failed discovery keeps the prior catalog and cutoff', async () => {
  const previous = { packages: { a: { monthlyDownloads: 1 } }, npmThrough: '2026-12-01' }
  const result = await refreshPackages(previous, registry([]))
  assert.deepEqual(result, { ...previous, failed: ['discovery'] })
})

test('an unpublished package and a pending first download report do not block active packages', async () => {
  const read = registry(['active', 'new'])
  const previous = { packages: { active: {}, removed: {} } }
  const result = await refreshPackages(previous, url => {
    if (url.endsWith('/removed') || (url.includes('/downloads/') && url.endsWith('/new'))) {
      throw Object.assign(new Error('not found'), { status: 404 })
    }
    return read(url)
  }, async () => {})
  assert.deepEqual(Object.keys(result.packages), ['active'])
  assert.deepEqual(result.failed, [])
})

test('a failed package preserves the entire prior snapshot and date', async () => {
  const previous = { packages: { a: { monthlyDownloads: 1 }, b: { monthlyDownloads: 2 } }, npmThrough: '2026-12-01' }
  const read = registry(['a', 'b'])
  const result = await refreshPackages(previous, url => {
    if (url.includes('/downloads/') && url.endsWith('/b')) throw new Error('simulated rate limit')
    return read(url)
  }, async () => {})
  assert.deepEqual(result, { ...previous, failed: ['b'] })
})
