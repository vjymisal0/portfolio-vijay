import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import { BsClaude, BsOpenai } from 'react-icons/bs'
import { FaLinkedin } from 'react-icons/fa'
import { ThemeToggle } from '@/components/controls'
import { chatgptPost as post } from '@/lib/portfolio'
import styles from './post.module.css'

const description = 'In 2022, I asked ChatGPT to write a Java program. Four years later, I’ve built my own agents to automate my day-to-day work.'
const screenshot = '/chatgpt-linkedin-2022.png'

const brands = {
  chatgpt: { name: 'ChatGPT', icon: BsOpenai, href: 'https://openai.com/index/chatgpt/' },
  linkedin: { name: 'LinkedIn', icon: FaLinkedin, href: screenshot },
  claude: { name: 'Claude Code', icon: BsClaude, href: 'https://code.claude.com/docs/en/overview' },
}

function Brand({ id }: { id: keyof typeof brands }) {
  const { name, icon: Icon, href } = brands[id]
  return (
    <a className={styles.brand} data-brand={id} href={href} target="_blank" rel="noopener noreferrer">
      <Icon aria-hidden="true" />
      <span className="sr-only">{name}</span>
      <span className={styles.label} aria-hidden="true">{name}</span>
    </a>
  )
}

export const metadata: Metadata = {
  title: post.title + ' — Vijay Misal',
  description,
  alternates: { canonical: post.url },
  openGraph: { type: 'article', title: post.title, description, url: post.url, publishedTime: post.date },
  twitter: { card: 'summary_large_image', title: post.title, description },
}

export default function Article() {
  return (
    <div className="portfolio">
      <header>
        <Link href="/#writing" className={styles.back}><ArrowLeft size={15} /> Vijay Misal</Link>
        <ThemeToggle />
      </header>
      <main>
        <article className={styles.post}>
          <div className={styles.byline}>
            <span>writing</span> / <time dateTime={post.date}>{post.dateLabel}</time>
          </div>
          <h1>{post.title}</h1>
          <p>
            On 1 December 2022, a day after <Brand id="chatgpt" /> launched,
            I tried it for the first time. I remember thinking, <em>Wait, do I even need to write code by hand anymore?</em>
          </p>
          <p>I found one of my early prompts in an old screenshot.</p>
          <blockquote>generate a java program for datagrampacket and datagramsocket</blockquote>
          <p>
            I was so impressed that I wrote a post on <Brand id="linkedin" /> about it.
            Well, <Brand id="chatgpt" /> wrote that too.
          </p>
          <figure>
            <a className={styles.image} href={screenshot} target="_blank" rel="noopener noreferrer">
              <Image src={screenshot} width={1337} height={757} unoptimized
                alt="My LinkedIn post showing ChatGPT’s Java example and my disclosure that ChatGPT wrote the review itself." />
              <span>View full size <ArrowUpRight size={13} aria-hidden="true" /></span>
            </a>
            <figcaption>My original post from 2022</figcaption>
          </figure>
          <p>
            Four years later, I only write code by hand when I have to.
          </p>
          <p>
            I’ve automated my day-to-day work with agents I built myself. For a task I’ve done
            before, I just call the right agent and it gets to work. I don’t have to explain
            the whole process every time.
          </p>
          <p>
            That leaves me more time for the part I enjoy most. I can dig into a problem,
            try a few different ways of solving it and see what actually works.
          </p>
          <p>
            I still like <Brand id="chatgpt" />, and it’s wild that you can generate images on the free plan.
            But if I could pick where that computing power went, I’d put it into coding agents.
          </p>
          <p>
            <Brand id="claude" /> is my favourite these days.
            Working with it feels a lot like the future I imagined back in 2022.
          </p>
        </article>
      </main>
      <footer>
        <Link href="/#writing" className="back"><ArrowLeft size={14} /> Back to writing</Link>
      </footer>
    </div>
  )
}
