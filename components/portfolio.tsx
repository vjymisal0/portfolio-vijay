'use client'

import { useState } from 'react'
import Image from 'next/image'
import { Aperture, ArrowRight, ArrowUp, ArrowUpRight, Braces, ChevronDown, Gauge, ImageMinus, Landmark, Mail, MessagesSquare } from 'lucide-react'
import { FaGithub, FaLinkedin, FaNpm } from 'react-icons/fa'
import { FaXTwitter } from 'react-icons/fa6'
import { chatgptPost, contributions, email, github, linkedin, projects, roles, xProfile } from '@/lib/portfolio'
import { Clock, QuickLinks, ThemeToggle } from '@/components/controls'

const icons = { focus: Aperture, chat: MessagesSquare, photo: ImageMinus, meter: Gauge, schema: Braces, bank: Landmark }

function SectionLabel({ title, count }: { title: string; count: number }) {
  return <h2><span>{title}</span><span aria-hidden="true">/</span>{String(count).padStart(2, '0')}</h2>
}

export default function Portfolio({ children }: { children: React.ReactNode }) {
  const [brief, setBrief] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const visibleProjects = showAll ? projects : projects.slice(0, brief ? 2 : 4)

  return (
    <div id="home" className="portfolio">
      <header>
        <a href="#home" aria-label="Vijay Misal home" className="monogram">
          <svg viewBox="0 0 46 22" width="44" height="22" aria-hidden="true">
            <path d="M2 3l7 16 7-16M20 19V3l8 11 8-11v16" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round" />
            <circle cx="42" cy="17" r="2.5" fill="var(--green)" />
          </svg>
        </a>
        <QuickLinks />
        <ThemeToggle />
      </header>

      <main>
        <picture>
          <source
            type="image/webp"
            srcSet="/kashmir-640.webp 640w, /kashmir-960.webp 960w, /kashmir-1280.webp 1280w"
            sizes="(max-width: 680px) calc(100vw - 40px), 640px"
          />
          <Image
            className="travel-cover"
            src="/kashmir.jpeg"
            alt="Sunlight through the pines on a hillside in Kashmir, October 2026"
            width={4000}
            height={3000}
            loading="eager"
            fetchPriority="high"
            unoptimized
          />
        </picture>

        <div className="profile">
          <div className="identity">
            <div className="portrait">
              <Image src="/vijay.png" alt="Vijay Misal" width={64} height={64} unoptimized />
            </div>
            <div>
              <h1>Vijay Misal</h1>
              <div className="byline">AI Engineer <Clock /></div>
            </div>
          </div>
          <div className="length" role="group" aria-label="Reading length">
            {['Quick read', 'Full view'].map((label, index) => (
              <button key={label} aria-pressed={brief === (index === 0)} onClick={() => {
                setBrief(index === 0)
                setShowAll(false)
              }}>{label}</button>
            ))}
          </div>
        </div>

        <div className="bio">
          <p>
            At <a href="#experience">Loopr AI</a>, I build computer vision systems that help inspectors spot defects on the factory floor.
          </p>
          {!brief && <p>
            Outside work, I make <a href="#builds">small tools</a> for working with images and AI.
            I’ve also contributed fixes to <a href={contributions[0].url}>Vite</a>, <a href={contributions[1].url}>Axios</a> and <a href={contributions[2].url}>Apache Superset</a>.
          </p>}
        </div>

        <nav aria-label="Contact" className="actions">
          <a href={`mailto:${email}`} className="pill primary"><Mail />Say hi</a>
          <a href={github} className="pill"><FaGithub />GitHub</a>
          <a href={xProfile} className="social" aria-label="X"><FaXTwitter /></a>
          <a href={linkedin} className="social" aria-label="LinkedIn"><FaLinkedin /></a>
          <a href="https://www.npmjs.com/~vjymisal0" className="social" aria-label="npm"><FaNpm size={19} /></a>
        </nav>

        <section id="experience" aria-label="Work">
          <SectionLabel title="Work" count={roles.length} />
          {roles.map((role, index) => (
            <details key={role.title} open={index === 0 && !brief}>
              <summary>
                <span className="company"><Image src="/loopr.svg" width={85} height={38} alt="" unoptimized /></span>
                <span className="position">
                  <strong>Loopr AI</strong>
                  <span>{role.title}</span>
                  <span className="dates">{role.period}</span>
                </span>
                <ChevronDown className="chevron" size={14} />
              </summary>
              <div className="description">
                <p>{role.summary}</p>
                {!brief && <p>{role.detail}</p>}
                <a href="https://www.loopr.ai/">loopr.ai</a>
              </div>
            </details>
          ))}
        </section>

        <section id="builds" aria-label="Projects">
          <div className="section-heading">
            <SectionLabel title="Projects" count={projects.length} />
            <button aria-controls="project-list" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
              {showAll ? 'Show fewer' : 'All projects'} <ArrowRight size={12} />
            </button>
          </div>
          <ul id="project-list">
            {visibleProjects.map(project => {
              const Icon = icons[project.icon]
              return (
                <li key={project.name}>
                  <a className={`project ${project.icon}`} href={project.url}>
                    <span className="project-mark"><Icon size={23} /></span>
                    <div><h3>{project.name}</h3><p>{project.description}</p></div>
                    <ArrowUpRight className="external" size={15} />
                  </a>
                </li>
              )
            })}
          </ul>
        </section>

        {children}

        <section id="writing" aria-label="Writing">
          <h2><span>Writing</span></h2>
          <a className="post-link" href={chatgptPost.url}>
            <span>{chatgptPost.title}</span>
            <time dateTime={chatgptPost.date}>{chatgptPost.dateLabel}</time>
            <ArrowRight size={15} aria-hidden="true" />
          </a>
        </section>
      </main>

      <footer>
        <a href={`mailto:${email}`}>{email}</a>
        <a href="#home" className="back">Back to top <ArrowUp size={14} /></a>
      </footer>
    </div>
  )
}
