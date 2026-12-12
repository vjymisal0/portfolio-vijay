'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  Mail,
  GitMerge,
  BookOpen,
  Package,
  Download,
  ChartNoAxesCombined,
  MapPin,
  ArrowUpRight,
  Copy,
  Check,
} from 'lucide-react'
import { FaGithub, FaLinkedin } from 'react-icons/fa'
import { NotableRepos } from './github-charts'
import RecentMerges from './recent-merges'
import { TiltCard } from './ui/tilt-card'
import { TechBadge } from './tech-badge'
import { contributions, firstPublishedDate, packages } from '@/lib/data'
import Sculpture from './sculpture'
import { getNpmTotals } from '@/app/actions/npm'

const repoCount = new Set(contributions.map((c) => c.repo)).size
// Snapshot fallbacks, replaced by the live npm totals once they load.
const snapshotDownloads = packages.reduce((sum, p) => sum + p.monthlyDownloads, 0)
const snapshotAllTime = packages.reduce((sum, p) => sum + p.allTimeDownloads, 0)
const sinceLabel = new Date(firstPublishedDate + 'T00:00:00').toLocaleDateString('en-US', {
  month: 'short',
  year: 'numeric',
})
const packageNames = packages.map((p) => p.name)

const email = 'misalvijay153@gmail.com'

const puneTime = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Kolkata',
  hour: 'numeric',
  minute: '2-digit',
})

function Location() {
  const [time, setTime] = useState('')
  useEffect(() => {
    const update = () => setTime(puneTime.format(new Date()))
    update()
    const timer = window.setInterval(update, 10000)
    return () => window.clearInterval(timer)
  }, [])
  return (
    <p className="flex items-center gap-2 text-xs uppercase tracking-[0.1em] text-muted-foreground">
      <MapPin size={16} className="text-[#ed5019]" /> Pune, India
      {time && <time className="ml-2 border-l border-border pl-4 tabular-nums">{time} IST</time>}
    </p>
  )
}

function CopyEmail() {
  const [message, setMessage] = useState('')
  useEffect(() => {
    if (!message) return
    const timer = window.setTimeout(() => setMessage(''), 2500)
    return () => window.clearTimeout(timer)
  }, [message])
  async function copy() {
    try {
      await navigator.clipboard.writeText(email)
      setMessage('Email copied')
    } catch {
      setMessage(email)
    }
  }
  return (
    <div className="relative flex">
      <button
        type="button"
        onClick={copy}
        title="Copy email address"
        aria-label="Copy email address"
        className="flex items-center rounded-r-lg border-l border-border px-3 text-muted-foreground hover:text-primary"
      >
        {message === 'Email copied' ? <Check size={16} /> : <Copy size={16} />}
      </button>
      <span
        role="status"
        className="absolute bottom-full right-0 mb-2 whitespace-nowrap rounded-md bg-foreground px-3 py-2 text-xs text-background empty:hidden"
      >
        {message}
      </span>
    </div>
  )
}

function useLiveDownloads() {
  const [live, setLive] = useState<{ month: number; allTime: number } | null>(null)
  useEffect(() => {
    getNpmTotals(packageNames, firstPublishedDate).then(
      (res) => res.success && setLive({ month: res.month, allTime: res.allTime }),
    )
  }, [])
  return live
}

function LiveDot() {
  return (
    <span className="relative flex h-1.5 w-1.5" title="Live from the npm registry">
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60 motion-reduce:hidden" />
      <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
    </span>
  )
}

const stack = ['TypeScript', 'React', 'NestJS', 'Node.js', 'Python', 'Go', 'Rust', 'n8n']

const highlights = [
  {
    label: '01 / Product engineering',
    title: 'AI engineering at Loopr AI',
    description:
      'Defect-detection models, the inference pipeline that serves them, and the product features built on top.',
    href: '/experience',
    action: 'See my experience',
  },
  {
    label: '02 / Automation',
    title: 'Systems beyond the demo',
    description:
      'AI systems that run a daily job on their own, check their own work, and only ask for help when it matters.',
    href: '/builds',
    action: 'Explore build systems',
  },
  {
    label: '03 / Open source',
    title: 'Fixes that ship upstream',
    description:
      'Bug fixes, features, and tests merged into projects maintained by other people, with notes on what each one changed.',
    href: '/oss',
    action: 'See contributions',
  },
]

export default function Introduction() {
  const live = useLiveDownloads()
  const stats = [
    { icon: GitMerge, value: contributions.length, label: 'Merged PRs' },
    { icon: BookOpen, value: repoCount, label: 'Repositories' },
    { icon: Package, value: packages.length, label: 'npm packages' },
    { icon: Download, value: live?.month ?? snapshotDownloads, label: 'Monthly downloads' },
    {
      icon: ChartNoAxesCombined,
      value: live?.allTime ?? snapshotAllTime,
      label: 'Total downloads',
      title: 'Since ' + sinceLabel,
    },
  ]

  return (
    <section aria-labelledby="intro-title" className="mx-auto max-w-[1200px] px-5 sm:px-8">
      <div className="grid items-center gap-9 pb-12 pt-3 lg:grid-cols-2 lg:gap-6 lg:pb-14 lg:pt-2">
        <div>
          <Location />
          <h1
            id="intro-title"
            className="mt-5 font-body text-[clamp(3.35rem,13.6vw,6rem)] font-semibold leading-none tracking-[-0.057em] lg:text-[clamp(5rem,7.7vw,6.1rem)]"
          >
            Vijay Misal<span className="text-[#f0531c]">.</span>
          </h1>
          <p className="mt-4 font-body text-2xl font-medium tracking-[-0.032em] sm:text-3xl">
            AI Engineer at Loopr AI
          </p>
          <p className="mt-5 max-w-[460px] font-body text-base leading-relaxed text-muted-foreground sm:text-lg">
            I build computer vision systems that spot defects on factory floors. I also build automation tools
            and contribute to open source, including Vite, axios, and Apache Superset.
          </p>
          <div className="mt-8 flex flex-wrap gap-3 font-body text-sm font-medium max-[420px]:gap-2 max-[420px]:text-xs">
            <Link
              href="/builds"
              className="group flex items-center gap-3 rounded-lg bg-foreground px-4 py-3.5 text-background hover:bg-primary max-[420px]:gap-1 max-[420px]:px-3 sm:px-6"
            >
              Explore my work{' '}
              <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
            </Link>
            <div className="flex rounded-lg border border-border hover:border-primary">
              <a
                href={'mailto:' + email}
                className="flex min-h-11 items-center gap-2 rounded-l-lg px-4 hover:text-primary max-[420px]:px-2 sm:px-5"
              >
                <Mail size={17} className="max-[365px]:hidden" /> Get in touch
              </a>
              <CopyEmail />
            </div>
          </div>
          <nav aria-label="Social profiles" className="mt-5 flex gap-6 font-body text-sm font-medium">
            <a
              href="https://github.com/vjymisal0"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 py-2 hover:text-primary"
            >
              <FaGithub size={18} /> GitHub <ArrowUpRight size={14} />
            </a>
            <a
              href="https://www.linkedin.com/in/vijaymisal/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 py-2 hover:text-primary"
            >
              <FaLinkedin size={18} /> LinkedIn <ArrowUpRight size={14} />
            </a>
          </nav>
        </div>
        <Sculpture />
      </div>

      <dl className="grid grid-cols-2 gap-y-6 border-y border-border py-7 sm:grid-cols-5 sm:divide-x sm:divide-border">
        {stats.map(({ icon: Icon, value, label, title }, i) => (
          <div
            title={title}
            key={label}
            className="flex flex-col-reverse items-start justify-end gap-1 last:col-span-2 sm:px-3 sm:last:col-span-1 lg:px-7"
          >
            <dt className="flex items-center gap-2 font-body text-sm text-muted-foreground">
              {label}
              {live && i >= 3 && <LiveDot />}
            </dt>
            <dd className="flex items-center gap-3 font-body text-2xl font-semibold tracking-tight tabular-nums lg:text-[32px]">
              <Icon size={21} strokeWidth={1.8} className="text-[#ec5019] sm:max-lg:hidden" />
              {value.toLocaleString('en-US')}
            </dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="selected-work-title" className="mt-14">
        <h2 id="selected-work-title" className="mb-6 font-body text-3xl font-semibold">
          What I work on
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {highlights.map((item) => (
            <TiltCard key={item.href} className="flex">
              <Link
                href={item.href}
                className="group flex w-full flex-col rounded-xl border border-border bg-card p-6 transition-colors hover:border-primary/60"
              >
                <span className="text-[10px] uppercase tracking-widest text-primary">{item.label}</span>
                <h3 className="mt-4 text-lg font-medium">{item.title}</h3>
                <p className="mb-6 mt-3 font-body text-sm leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
                <span className="mt-auto inline-flex items-center gap-2 text-xs font-medium text-primary">
                  {item.action} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Link>
            </TiltCard>
          ))}
        </div>
      </section>

      <ul aria-label="Tech stack" className="mt-6 flex flex-wrap gap-2">
        {stack.map((t) => (
          <li key={t}>
            <TechBadge tech={t} />
          </li>
        ))}
      </ul>
      <div className="mt-12 grid gap-8 border-t border-border pt-10 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="min-w-0">
          <NotableRepos />
          <Link
            href="/oss"
            className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary hover:underline"
          >
            Explore my contributions <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <RecentMerges />
      </div>
    </section>
  )
}
