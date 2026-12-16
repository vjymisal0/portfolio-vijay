'use client'

import Image from 'next/image'
import { useState } from 'react'
import { ChevronDown, Search, Star } from 'lucide-react'
import type { Contribution } from '@/lib/data'
import styles from './open-source.module.css'

type Repo = { repo: string; ownerId?: number }
type PullRequest = Repo & Pick<Contribution, 'title' | 'url' | 'number' | 'date' | 'additions' | 'deletions'>
type Highlight = Repo & { url: string; stars: number }
const shortNumber = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
const shortDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const previewSize = 5

function Avatar({ repo, ownerId }: Repo) {
  const [failed, setFailed] = useState(false)
  const owner = repo.split('/')[0]
  return (
    <span className={styles.avatar} aria-hidden="true">
      {failed || !ownerId ? owner.slice(0, 2) : (
        <Image src={`https://avatars.githubusercontent.com/u/${ownerId}?s=64`} width={28} height={28}
          alt="" onError={() => setFailed(true)} />
      )}
    </span>
  )
}

function Diff({ additions, deletions }: Pick<PullRequest, 'additions' | 'deletions'>) {
  if (additions == null || deletions == null) return null
  const total = additions + deletions
  const green = additions && deletions ? Math.max(1, Math.min(4, Math.round(5 * additions / total))) : additions ? 5 : 0
  return (
    <span className={styles.diff} title={`${additions} lines added, ${deletions} removed`}>
      <span>+{shortNumber.format(additions)}</span>
      <span>−{shortNumber.format(deletions)}</span>
      {total > 0 && <span className={styles.blocks} aria-hidden="true">
        {[0, 1, 2, 3, 4].map(i => <i key={i} className={i < green ? styles.added : styles.removed} />)}
      </span>}
    </span>
  )
}

export default function OpenSource({ pullRequests, highlights, repoCount }: {
  pullRequests: PullRequest[]
  highlights: Highlight[]
  repoCount: number
}) {
  const [expanded, setExpanded] = useState(false)
  const [query, setQuery] = useState('')
  const filter = query.trim().toLowerCase()
  const visible = expanded ? pullRequests.filter(pr =>
    `${pr.repo} #${pr.number} ${pr.title}`.toLowerCase().includes(filter)
  ) : pullRequests.slice(0, previewSize)

  return (
    <section id="oss" aria-label="Open source" className={styles.section}>
      <h2><span>Open source</span></h2>
      <div className={styles.summary}>
        <div className={styles.stack}>
          {highlights.map(({ repo, stars, url, ownerId }) => (
            <a key={repo} href={url} aria-label={`View contribution to ${repo}`}>
              <Avatar repo={repo} ownerId={ownerId} />
              <span className={styles.tooltip} aria-hidden="true">{repo} <Star size={11} fill="currentColor" /> {shortNumber.format(stars)}</span>
            </a>
          ))}
        </div>
        <p><strong>{pullRequests.length}</strong> merged PRs across <strong>{repoCount}</strong> repositories</p>
      </div>

      <div id="contribution-list" className={styles.panel} data-expanded={expanded}>
        {expanded && (
          <label className={styles.filter}>
            <Search size={15} aria-hidden="true" />
            <input type="search" aria-label="Filter contributions" placeholder="Filter by repository or PR"
              value={query} onChange={event => setQuery(event.target.value)} />
            <span aria-live="polite">{visible.length}</span>
          </label>
        )}
        <ul key={filter} className={styles.list} aria-label="Merged pull requests">
          {visible.map((pr, index) => (
            <li key={pr.url} style={{ animationDelay: `${Math.min(index, 9) * 32}ms` }}>
              <a className={styles.row} href={pr.url} title={`${pr.repo} #${pr.number} · ${pr.title}`}>
                <Avatar repo={pr.repo} ownerId={pr.ownerId} />
                <div className={styles.body}>
                  <h3>{pr.title}</h3>
                  <div className={styles.meta}>
                    <span>{pr.repo}<span className="sr-only"> #{pr.number}</span></span>
                    <Diff additions={pr.additions} deletions={pr.deletions} />
                  </div>
                </div>
                <time dateTime={pr.date} title={pr.date}>{shortDate.format(new Date(pr.date))}</time>
              </a>
            </li>
          ))}
        </ul>
        {!visible.length && <p className={styles.empty}>No matching contributions.</p>}
      </div>
      <button className={styles.toggle} aria-controls="contribution-list" aria-expanded={expanded}
        onClick={() => { setExpanded(!expanded); setQuery('') }}>
        {expanded ? 'Show fewer' : `Show all ${pullRequests.length}`} <ChevronDown size={14} />
      </button>
    </section>
  )
}
