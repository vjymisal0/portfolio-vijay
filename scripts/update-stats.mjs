#!/usr/bin/env node
// Refreshes lib/generated/stats.json with npm 30-day and all-time downloads and newly
// merged upstream PRs. Never touches lib/data.ts (it only reads it).
//
// Usage: npm run stats:update   (loads .env via node --env-file)
// Requires Node 20.12+, no dependencies.

import { refreshPackages } from './npm-downloads.mjs'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const DATA_TS = join(ROOT, 'lib/data.ts')
const STATS_JSON = join(ROOT, 'lib/generated/stats.json')

// Fallback for running without --env-file.
if (!process.env.GITHUB_TOKEN && existsSync(join(ROOT, '.env')) && process.loadEnvFile) {
  process.loadEnvFile(join(ROOT, '.env'))
}

const { GITHUB_TOKEN, NOTIFY_WEBHOOK_URL } = process.env
const GITHUB_USERNAME = process.env.GITHUB_USERNAME || 'vjymisal0'

class FatalError extends Error {}

async function notify(text) {
  if (!NOTIFY_WEBHOOK_URL) return
  try {
    // `content` = Discord, `text` = Slack / Telegram sendMessage (?chat_id=… in the URL).
    await fetch(NOTIFY_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ content: text, text, disable_web_page_preview: true }),
    })
  } catch (err) {
    console.warn(`[warn] webhook failed: ${err.message}`)
  }
}

// --- Read the hand-written data from lib/data.ts (text only, no TS import) ---

function sliceBlock(src, startMarker) {
  const start = src.indexOf(startMarker)
  if (start === -1) throw new FatalError(`Could not find "${startMarker}" in lib/data.ts`)
  const end = src.indexOf('\n]', start)
  return src.slice(start, end)
}

async function readDataTs() {
  const src = await readFile(DATA_TS, 'utf8')
  const pkgBlock = sliceBlock(src, 'const basePackages = [')
  const packageNames = [...pkgBlock.matchAll(/^\s*name:\s*'([^']+)'/gm)].map((m) => m[1])
  const contribBlock = sliceBlock(src, 'const handContributions')
  const handUrls = new Set([...contribBlock.matchAll(/url:\s*'([^']+)'/g)].map((m) => m[1]))
  const kindBlock = src.slice(src.indexOf('export type Kind'), src.indexOf('\n', src.indexOf('export type Kind')))
  const kinds = [...kindBlock.matchAll(/'([a-z-]+)'/g)].map((m) => m[1])
  if (!packageNames.length) throw new FatalError('No package names found in lib/data.ts')
  if (!kinds.length) throw new FatalError('No Kind union found in lib/data.ts')
  return { packageNames, handUrls, kinds }
}

// --- GitHub ---

async function gh(url) {
  const res = await fetch(url.startsWith('http') ? url : `https://api.github.com${url}`, {
    headers: {
      Authorization: `Bearer ${GITHUB_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'portfolio-stats-updater',
    },
  })
  if (res.status === 401) throw new FatalError('GitHub auth failed (401): check GITHUB_TOKEN')
  if (!res.ok) {
    const msg = `GitHub ${res.status} for ${url}: ${(await res.text()).slice(0, 200)}`
    // 403/429 on the search endpoint means we can't trust the result set.
    if (url.includes('/search/')) throw new FatalError(msg)
    throw new Error(msg)
  }
  return res.json()
}

function makeKindInferrer(kinds) {
  const pick = (...candidates) => candidates.find((k) => kinds.includes(k))
  const fallback = pick('cleanup', 'fix') ?? kinds[0]
  const byPrefix = {
    fix: pick('fix', 'bugfix', 'bug'),
    bugfix: pick('fix', 'bugfix', 'bug'),
    hotfix: pick('fix', 'bugfix', 'bug'),
    feat: pick('feature', 'feat'),
    feature: pick('feature', 'feat'),
    test: pick('tests', 'test'),
    tests: pick('tests', 'test'),
    docs: pick('docs', 'doc'),
    doc: pick('docs', 'doc'),
    chore: pick('cleanup'),
    refactor: pick('cleanup'),
    style: pick('cleanup'),
    perf: pick('cleanup'),
    build: pick('cleanup'),
    ci: pick('cleanup'),
  }
  return (title) => {
    const m = title.trim().match(/^([a-z]+)(\([^)]*\))?!?:/i)
    if (m) return byPrefix[m[1].toLowerCase()] ?? fallback
    // No conventional prefix: rough keyword guess.
    if (/\b(fix|fixes|fixed|bug|crash|error)\b/i.test(title)) return pick('fix') ?? fallback
    if (/\b(add|adds|support|implement|introduce)\b/i.test(title)) return pick('feature') ?? fallback
    if (/\b(doc|docs|readme|typo)\b/i.test(title)) return pick('docs') ?? fallback
    if (/\btests?\b/i.test(title)) return pick('tests') ?? fallback
    return fallback
  }
}

async function searchMergedPRs() {
  const q = `is:pr is:merged author:${GITHUB_USERNAME} -user:${GITHUB_USERNAME}`
  const items = []
  for (let page = 1; page <= 10; page++) {
    const body = await gh(
      `/search/issues?q=${encodeURIComponent(q)}&sort=created&order=desc&per_page=100&page=${page}`
    )
    items.push(...body.items)
    if (body.items.length < 100 || items.length >= Math.min(body.total_count, 1000)) break
  }
  return items
}

// --- main ---

async function main() {
  if (!GITHUB_TOKEN) throw new FatalError('GITHUB_TOKEN is not set (see .env.example)')

  const { packageNames, handUrls, kinds } = await readDataTs()
  const prev = existsSync(STATS_JSON)
    ? JSON.parse(await readFile(STATS_JSON, 'utf8'))
    : { updatedAt: null, packages: {}, contributions: [] }

  const { packages, npmThrough, failed } = await refreshPackages(packageNames, prev)
  const pkgUpdated = packageNames.filter(name =>
    packages[name]?.monthlyDownloads !== prev.packages[name]?.monthlyDownloads
  ).length
  const totalDownloads = Object.values(packages).reduce((s, p) => s + p.monthlyDownloads, 0)
  const allTimeTotal = Object.values(packages).reduce((s, p) => s + (p.allTimeDownloads ?? 0), 0)
  const firstPublished = Object.values(packages).map((p) => p.firstPublished).filter(Boolean).sort()[0]

  // GitHub
  await gh('/user') // fails fast with a clear message on bad tokens
  const inferKind = makeKindInferrer(kinds)
  const knownUrls = new Set([...handUrls, ...(prev.contributions ?? []).map((c) => c.url)])
  const ownerIds = { ...prev.ownerIds }
  const langCache = new Map()
  const added = []

  for (const item of await searchMergedPRs()) {
    const url = item.html_url
    if (knownUrls.has(url)) continue
    const repo = item.repository_url.replace('https://api.github.com/repos/', '')

    // Confirm via the PR API: search occasionally returns stale hits (e.g.
    // PRs in repos that have since gone private), which would be dead links.
    let pull
    try {
      pull = await gh(item.pull_request.url)
    } catch (err) {
      console.warn(`[warn] skipping ${url}: ${err.message.split(':')[0]}`)
      continue
    }
    if (!pull.merged_at) continue // not actually merged

    if (!langCache.has(repo)) {
      try {
        const r = await gh(item.repository_url)
        langCache.set(repo, { language: r.language ?? null, private: !!r.private })
      } catch (err) {
        console.warn(`[warn] repo ${repo}: ${err.message}`)
        langCache.set(repo, { language: null, private: false })
      }
    }
    const { language: lang, private: isPrivate } = langCache.get(repo)
    // The token may see private repos (e.g. as a collaborator); visitors can't,
    // so those links would 404 on the site.
    if (isPrivate) {
      console.warn(`[warn] skipping ${url}: private repo`)
      continue
    }

    const owner = pull.base?.repo?.owner
    if (owner?.id) ownerIds[repo.split('/')[0]] = owner.id
    added.push({
      repo,
      title: item.title,
      url,
      number: item.number,
      date: pull.merged_at.slice(0, 10),
      additions: pull.additions,
      deletions: pull.deletions,
      kind: inferKind(item.title),
      techs: lang ? [lang] : [],
      auto: true,
    })
    knownUrls.add(url)
  }

  const contributions = [...added, ...(prev.contributions ?? [])]
    // drop auto entries that have since been hand-copied into data.ts
    .filter((c) => !handUrls.has(c.url))
    .sort((a, b) => b.date.localeCompare(a.date) || b.number - a.number)

  const next = { updatedAt: new Date().toISOString(), npmThrough, packages, contributions, ownerIds }
  const strip = ({ updatedAt, ...rest }) => JSON.stringify(rest)
  const changed = strip(next) !== strip(prev)

  if (changed) {
    await mkdir(dirname(STATS_JSON), { recursive: true })
    await writeFile(STATS_JSON, JSON.stringify(next, null, 2) + '\n')
  }

  const prevTotal = Object.values(prev.packages ?? {}).reduce((s, p) => s + p.monthlyDownloads, 0)
  const fmt = (n) => n.toLocaleString('en-US')
  const delta = (n) => (n > 0 ? `+${fmt(n)}` : n < 0 ? `−${fmt(-n)}` : '±0')
  const pkgLines = packageNames
    .filter((n) => packages[n])
    .sort((a, b) => packages[b].monthlyDownloads - packages[a].monthlyDownloads)
    .map((n) => {
      const now = packages[n].monthlyDownloads
      const was = prev.packages?.[n]?.monthlyDownloads
      return `  ${n}: ${fmt(now)}${was === undefined ? ' (new)' : was !== now ? ` (${delta(now - was)})` : ''}`
    })

  const summary = [
    `Portfolio stats: ${changed ? 'UPDATED' : 'no changes'}`,
    ``,
    `npm, 30 days through ${npmThrough}: ${fmt(totalDownloads)} total${prevTotal ? ` (${delta(totalDownloads - prevTotal)})` : ''}`,
    `npm, all time (since ${firstPublished}): ${fmt(allTimeTotal)} total`,
    `packages changed: ${pkgUpdated}/${packageNames.length}${failed.length ? ` | failed, retained complete npm snapshot: ${failed.join(', ')}` : ''}`,
    ...pkgLines,
    ``,
    `new merged PRs: ${added.length}`,
    ...added.map((c) => `  + ${c.repo}#${c.number} (${c.date}, ${c.kind}) ${c.title}`),
    `PRs on site: ${handUrls.size + contributions.length} (${handUrls.size} hand-written + ${contributions.length} auto)`,
  ].join('\n')
  console.log(summary)

  // Compact chat message: totals, biggest movers, new PRs only.
  const moves = packageNames
    .filter((n) => packages[n] && prev.packages?.[n] !== undefined)
    .map((n) => [n, packages[n].monthlyDownloads - prev.packages[n].monthlyDownloads])
    .filter(([, d]) => d !== 0)
  const ups = moves.filter(([, d]) => d > 0).sort((a, b) => b[1] - a[1]).slice(0, 3)
  const downs = moves.filter(([, d]) => d < 0).sort((a, b) => a[1] - b[1]).slice(0, 2)
  const totalPRs = handUrls.size + contributions.length
  const body = [
    `📦 npm (30d): ${fmt(totalDownloads)}${prevTotal ? ` (${delta(totalDownloads - prevTotal)})` : ''} · ${pkgUpdated}/${packageNames.length} pkgs changed`,
    `📦 npm (all time): ${fmt(allTimeTotal)}`,
    ups.length ? `▲ ${ups.map(([n, d]) => `${n} ${delta(d)}`).join(', ')}` : null,
    downs.length ? `▼ ${downs.map(([n, d]) => `${n} ${delta(d)}`).join(', ')}` : null,
    failed.length ? `⚠️ npm fetch failed (kept complete previous snapshot): ${failed.join(', ')}` : null,
    `🔀 PRs on site: ${totalPRs} · ${added.length ? `${added.length} new` : 'none new'}`,
    ...added.slice(0, 5).map((c) => `+ ${c.repo}#${c.number} (${c.kind}): ${c.title}`),
    added.length > 5 ? `…and ${added.length - 5} more` : null,
  ]
    .filter(Boolean)
    .join('\n')
  if (process.env.NOTIFY_BODY_FILE) await writeFile(process.env.NOTIFY_BODY_FILE, body + '\n')

  // update-stats.sh sets NOTIFY_DEFER=1 and sends one combined message with the git result.
  if (!process.env.NOTIFY_DEFER) await notify(`${changed ? '✅ Portfolio stats updated' : 'ℹ️ Portfolio stats unchanged'}\n${body}`)
}

main().catch(async (err) => {
  const msg = `Portfolio stats update FAILED: ${err.message}`
  console.error(msg)
  if (!process.env.NOTIFY_DEFER) await notify(msg)
  process.exit(1)
})
