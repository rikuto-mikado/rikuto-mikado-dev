import type { ReactNode } from 'react'
import { CONTACT_EMAIL } from '../../config'
import type { BlogPost } from '../../data/blogPosts'
import type { ShellText } from '../../data/shellText'
import { fill } from '../../data/shellText'
import type { SocialLink } from '../../data/socialLinks'
import type { CourseItem, ProjectItem, TimelineItem, UiText } from '../../data/translations'
import type { SearchItem } from '../../lib/search'
import type { FeedState } from '../../lib/studyLog'
import { formatDuration, minutesInWeek, toDayKey, totalByCategory, weekRange } from '../../lib/studyLog'
import { displayUrl, pad2 } from '../../lib/content'
import Link from './Link'
import WaveStrip from './WaveStrip'

interface RootViewProps {
  ui: UiText
  shell: ShellText
  pillars: SearchItem[]
  active: number
  onActivate: (index: number) => void
  posts: BlogPost[]
  projects: ProjectItem[]
  courses: CourseItem[]
  events: TimelineItem[]
  links: SocialLink[]
  feed: FeedState
}

/**
 * The palette at rest. Desktop: pillars on the left; identity and a live preview of the highlighted
 * pillar on the right. Mobile: a vertical home screen — identity up top, a thin wave divider, and
 * the six pillars in the thumb zone at the bottom.
 */
export default function RootView(props: RootViewProps) {
  const { ui, pillars, active, onActivate } = props

  const current = props.events.find((e) => e.isCurrent)
  const weekMinutes = props.feed.status === 'ready' ? minutesInWeek(props.feed.entries, props.feed.fetchedAt) : null

  return (
    <div className="flex min-h-[calc(100dvh-3rem-1px-env(safe-area-inset-top))] flex-col px-5 py-8 md:grid md:h-full md:min-h-full md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] md:grid-rows-[auto_minmax(0,1fr)] md:px-0 md:py-0">
      {/* Identity: the upper zone on mobile, top of the right (elevated) column on desktop */}
      <header className="pt-2 md:col-start-2 md:row-start-1 md:border-b md:border-l md:border-line md:bg-raise md:px-7 md:pb-4 md:pt-6">
        <p className="flex items-center gap-3 font-pixel text-[21px] text-fg max-md:leading-none md:gap-2.5 md:text-[15px]">
          <span aria-hidden="true" className="lamp" />
          Rikuto Mikado
        </p>
        <p className="mt-5 max-w-[30ch] text-[17px] leading-[1.55] text-body md:mt-2.5 md:max-w-[40ch] md:text-[13.5px] md:leading-relaxed">
          {ui.heroBadge}
        </p>
        <p className="mt-4 font-mono text-[11px] text-muted md:mt-2">{ui.locationText}</p>

        {/* Mobile: what is happening now, as two quiet instrument readouts */}
        <div className="mt-7 space-y-2.5 border-l border-line pl-3.5 md:hidden">
          {current && (
            <p className="flex items-center gap-2.5 font-mono text-[11px] text-muted">
              <span className="punch inline-flex shrink-0 items-center gap-1.5 font-pixel text-[10px]">
                <span aria-hidden="true" className="lamp live-dot" />
                now
              </span>
              <span className="min-w-0 truncate text-body">{current.title}</span>
            </p>
          )}
          <p className="flex items-center gap-2.5 font-mono text-[11px] text-muted">
            <span className="shrink-0">study-log</span>
            <span className="text-body">
              {weekMinutes === null ? '—' : `${formatDuration(weekMinutes)} ${ui.studyLogThisWeek.toLowerCase()}`}
            </span>
          </p>
        </div>
      </header>

      {/* Mobile: a full-bleed wave field taking all the space left between identity and navigation */}
      <div className="-mx-5 mt-8 flex min-h-12 flex-1 flex-col md:hidden">
        <WaveStrip className="min-h-12 flex-1" />
      </div>

      {/* Pillars */}
      {/* Mobile: the lower, thumb-friendly zone, pushed to the bottom of the first screen */}
      <nav aria-label="Sections" className="mt-auto flex flex-col pt-8 md:col-start-1 md:row-span-2 md:row-start-1 md:mt-0 md:justify-center md:px-5 md:py-6">
        <ul className="border-t border-line md:border-t-0">
          {pillars.map((item, index) => {
            const isActive = index === active
            return (
              <li key={item.id} className="border-b border-line md:border-b-0">
                <Link
                  to={item.route}
                  onMouseMove={() => !isActive && onActivate(index)}
                  onFocus={() => onActivate(index)}
                  data-active={isActive ? 'true' : undefined}
                  className="bar bar-md tap-invert group flex min-h-[58px] w-full items-center gap-4 px-2 transition-colors duration-100 md:min-h-[66px] md:px-4"
                >
                  <span aria-hidden="true" className="w-6 shrink-0 font-pixel text-[11px]">
                    <span className={`text-muted transition-colors duration-100 group-hover:text-accent ${isActive ? 'md:punch md:group-hover:text-(--c-punch-fg)' : ''}`}>
                      {pad2(index + 1)}
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-pixel text-[15px] uppercase tracking-wide text-fg md:text-[13px]">{item.label}</span>
                    <span className="mt-1 block truncate text-[12px] text-muted">{item.sub}</span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={`shrink-0 font-mono text-sm transition-colors duration-100 md:text-xs ${isActive ? 'md:text-fg' : ''} text-muted group-hover:text-fg`}
                  >
                    →
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Preview of the highlighted pillar (desktop) */}
      <aside aria-live="polite" className="hidden min-h-0 flex-col border-l border-line px-7 pb-5 md:col-start-2 md:row-start-2 md:flex md:bg-raise">
        <div className="min-h-0 flex-1 overflow-hidden pt-4">
          <Preview {...props} id={pillars[active]?.id} />
        </div>
        <p className="pt-3 font-mono text-[10.5px] text-muted">{ui.copyright}</p>
      </aside>

      <p className="pt-6 font-mono text-[10.5px] text-muted md:hidden">{ui.copyright}</p>
    </div>
  )
}

function PreviewBlock({ label, meta, children }: { label: string; meta?: ReactNode; children: ReactNode }) {
  return (
    <div key={label} className="animate-fade-in">
      <p className="flex items-baseline justify-between gap-3 border-b border-line-soft pb-2.5">
        <span className="font-pixel text-[11px] text-accent">{label}</span>
        {meta && <span className="font-mono text-[10.5px] text-muted">{meta}</span>}
      </p>
      <div className="mt-4">{children}</div>
    </div>
  )
}

function Line({ k, v }: { k: string; v: ReactNode }) {
  return (
    <div className="flex items-baseline gap-3 py-1 font-mono text-[11.5px]">
      <span className="w-20 shrink-0 text-muted">{k}</span>
      <span className="min-w-0 truncate text-fg">{v}</span>
    </div>
  )
}

/** A numbered index line: `02  Title ........ meta` */
function IndexLine({ n, title, meta }: { n: number; title: string; meta?: string }) {
  return (
    <li className="flex items-baseline gap-3 border-b border-line-soft py-1.5 last:border-b-0">
      <span className="w-5 shrink-0 font-pixel text-[9.5px] text-muted">{pad2(n)}</span>
      <span className="min-w-0 flex-1 truncate text-[12.5px] text-body">{title}</span>
      {meta && <span className="shrink-0 font-mono text-[10.5px] tabular-nums text-muted">{meta}</span>}
    </li>
  )
}

function Preview({ id, ui, shell, posts, projects, courses, events, links, feed }: RootViewProps & { id?: string }) {
  switch (id) {
    case 'about': {
      const latest = courses[courses.length - 1]
      return (
        <PreviewBlock label="about.md" meta={ui.locationText}>
          <p className="line-clamp-5 text-[13px] leading-[1.75] text-body">{ui.heroLead}</p>
          <div className="mt-4 border-t border-line-soft pt-2">
            <Line k="focus" v={ui.aboutBadge1} />
            <Line k="credentials" v={courses.length} />
            {latest && <Line k="latest" v={latest.title} />}
          </div>
        </PreviewBlock>
      )
    }
    case 'trajectory': {
      const current = events.find((e) => e.isCurrent) ?? events[events.length - 1]
      const index = events.indexOf(current)
      const next = index > 0 ? events[index - 1] : undefined
      const prev = events[index + 1]
      return (
        <PreviewBlock label="trajectory.log" meta={current?.location ?? current?.category}>
          {current && (
            <>
              <p className="flex items-center gap-2 font-mono text-[11px] text-muted">
                <span className="punch inline-flex items-center gap-1.5 font-pixel text-[10px]">
                  <span aria-hidden="true" className="lamp live-dot" />
                  now
                </span>
                {current.period}
              </p>
              <p className="mt-2 text-[15px] font-medium leading-snug text-fg">{current.title}</p>
              <p className="mt-2 line-clamp-3 text-[12.5px] leading-[1.7] text-body">{current.narrative}</p>
            </>
          )}
          <div className="mt-4 border-t border-line-soft pt-2">
            {prev && <Line k="before" v={prev.title} />}
            {next && <Line k="next" v={next.title} />}
          </div>
        </PreviewBlock>
      )
    }
    case 'projects': {
      const lead = projects[0]
      return (
        <PreviewBlock label="projects/" meta={fill(shell.works, { n: projects.length })}>
          {lead && (
            <>
              <p className="flex items-baseline justify-between gap-3">
                <span className="font-pixel text-[14px] text-fg">{lead.title}</span>
                <span className="font-mono text-[10.5px] tabular-nums text-muted">{lead.period}</span>
              </p>
              <p className="mt-1.5 font-mono text-[11px] text-accent">{lead.category}</p>
              <p className="mt-2.5 line-clamp-3 text-[12.5px] leading-[1.7] text-body">{lead.description}</p>
            </>
          )}
          <ul className="mt-4 border-t border-line-soft pt-1">
            {projects.slice(1, 5).map((p, i) => (
              <IndexLine key={p.id} n={i + 2} title={p.title} meta={p.period} />
            ))}
          </ul>
        </PreviewBlock>
      )
    }
    case 'blog': {
      const latest = posts[0]
      return (
        <PreviewBlock label="blog/" meta={fill(shell.essays, { n: posts.length })}>
          {latest && (
            <>
              <p className="font-mono text-[11px] text-muted">
                {latest.date} · <span className="text-accent">{latest.category}</span>
              </p>
              <p className="mt-1.5 line-clamp-2 text-[15px] font-medium leading-snug text-fg">{latest.title}</p>
              <p className="mt-2 line-clamp-2 text-[12.5px] leading-[1.7] text-body">{latest.excerpt}</p>
            </>
          )}
          <ul className="mt-4 border-t border-line-soft pt-1">
            {posts.slice(1, 4).map((p, i) => (
              <IndexLine key={p.id} n={i + 2} title={p.title} meta={p.date} />
            ))}
          </ul>
        </PreviewBlock>
      )
    }
    case 'study-log': {
      if (feed.status !== 'ready')
        return (
          <PreviewBlock label="study-log.log" meta="typbox">
            <p className="flex items-center gap-2 font-mono text-[11px] text-muted">
              <span aria-hidden="true" className={feed.status === 'loading' ? 'lamp live-dot' : 'inline-block h-1 w-1 bg-muted'} />
              {feed.status === 'loading' ? ui.studyLogLoading : ui.studyLogError}
            </p>
          </PreviewBlock>
        )
      const { start, end } = weekRange(feed.fetchedAt)
      const [startKey, endKey] = [toDayKey(start), toDayKey(end)]
      const week = feed.entries.filter((e) => e.date >= startKey && e.date <= endKey)
      const weekMinutes = week.reduce((sum, e) => sum + e.duration_minutes, 0)
      const categories = totalByCategory(week).slice(0, 3)
      const top = categories[0]?.minutes ?? 0
      const latest = feed.entries.reduce<(typeof feed.entries)[number] | undefined>((a, e) => (!a || e.date > a.date ? e : a), undefined)
      return (
        <PreviewBlock label="study-log.log" meta="typbox">
          <p className="flex items-center gap-2 font-mono text-[11px] text-muted">
            <span className="punch inline-flex items-center gap-1.5 font-pixel text-[10px]">
              <span aria-hidden="true" className="lamp live-dot" />
              live
            </span>
            {ui.studyLogThisWeek.toLowerCase()}
          </p>
          <p className="mt-2.5 flex items-baseline gap-3">
            <span className="font-pixel text-[26px] leading-none tabular-nums text-fg">{formatDuration(weekMinutes)}</span>
            <span className="font-mono text-[11px] text-muted">
              {week.length} {ui.studyLogSessions.toLowerCase()} · {formatDuration(minutesInWeek(feed.entries, feed.fetchedAt, 1))} last week
            </span>
          </p>
          {categories.length > 0 ? (
            <ul className="mt-4 space-y-2 border-t border-line-soft pt-3">
              {categories.map((c) => (
                <li key={c.code} className="grid grid-cols-[minmax(0,7rem)_1fr_3rem] items-center gap-3 font-mono text-[11px]">
                  <span className="truncate text-body">{c.name}</span>
                  <span aria-hidden="true" className="h-[3px] bg-line-soft">
                    <span className="block h-full bg-accent" style={{ width: `${Math.max(6, (c.minutes / top) * 100)}%` }} />
                  </span>
                  <span className="text-right tabular-nums text-muted">{formatDuration(c.minutes)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 border-t border-line-soft pt-3 font-mono text-[11px] text-muted">{ui.studyLogWeekEmpty}</p>
          )}
          {latest && (
            <div className="mt-4 border-t border-line-soft pt-2">
              <Line k="latest" v={latest.date} />
              {latest.topic && <Line k="topic" v={latest.topic} />}
            </div>
          )}
        </PreviewBlock>
      )
    }
    case 'contact':
      return (
        <PreviewBlock label="contact.txt">
          <Line k="email" v={CONTACT_EMAIL} />
          {links.map((link) => (
            <Line key={link.name} k={link.name.toLowerCase()} v={<span className="text-muted">{displayUrl(link.url)}</span>} />
          ))}
        </PreviewBlock>
      )
    default:
      return null
  }
}
