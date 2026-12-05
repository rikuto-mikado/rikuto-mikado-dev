import { useMemo, useState } from 'react'
import type { ShellText } from '../../data/shellText'
import { fill } from '../../data/shellText'
import type { Language, UiText } from '../../data/translations'
import type { FeedState } from '../../lib/studyLog'
import {
  RECENT_DAY_COUNT,
  formatDuration,
  formatExactMinutes,
  formatMonthDay,
  formatSessions,
  groupByDay,
  minutesInWeek,
  minutesOnDay,
  parseDay,
  percentChange,
  toDayKey,
  totalByCategory,
  weekRange,
  windowStartKey,
} from '../../lib/studyLog'
import { DocBody, DocTitle, SectionHeading } from '../doc/Doc'

interface StudyLogViewProps {
  ui: UiText
  shell: ShellText
  lang: Language
  feed: FeedState
  /** `day-YYYY-MM-DD` when opened from a search result */
  anchor?: string
}

/** study-log.log: the typbox feed as a crisp, reverse-chronological log. */
export default function StudyLogView({ ui, shell, lang, feed, anchor }: StudyLogViewProps) {
  const entries = useMemo(() => (feed.status === 'ready' ? feed.entries : []), [feed])
  const days = useMemo(() => groupByDay(entries), [entries])
  const locale = lang === 'ja' ? 'ja-JP' : 'en-US'

  // The breakdown covers the current Monday–Sunday week
  const week = useMemo(() => (feed.status === 'ready' ? weekRange(feed.fetchedAt) : null), [feed])
  const weekCategories = useMemo(() => {
    if (!week) return []
    const startKey = toDayKey(week.start)
    const endKey = toDayKey(week.end)
    return totalByCategory(entries.filter((entry) => entry.date >= startKey && entry.date <= endKey))
  }, [entries, week])

  const totalMinutes = days.reduce((sum, day) => sum + day.minutes, 0)
  const weekMinutes = weekCategories.reduce((sum, category) => sum + category.minutes, 0)
  const maxCategoryMinutes = weekCategories[0]?.minutes ?? 0
  const lastWeekMinutes = feed.status === 'ready' ? minutesInWeek(entries, feed.fetchedAt, 1) : 0
  const weekChange = percentChange(weekMinutes, lastWeekMinutes)

  // Rolling 7-day window (today and the 6 days before), one bar per calendar day
  const chartDays = useMemo(() => {
    if (feed.status !== 'ready') return []
    const byDay = new Map(days.map((day) => [day.date, day.minutes]))
    const today = feed.fetchedAt
    return Array.from({ length: RECENT_DAY_COUNT }, (_, i) => {
      const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (RECENT_DAY_COUNT - 1 - i))
      const key = toDayKey(date)
      return { key, date, minutes: byDay.get(key) ?? 0, isToday: i === RECENT_DAY_COUNT - 1 }
    })
  }, [days, feed])
  const maxChartMinutes = Math.max(1, ...chartDays.map((day) => day.minutes))

  const windowStart = feed.status === 'ready' ? windowStartKey(feed.fetchedAt, RECENT_DAY_COUNT) : ''
  const recentDays = days.filter((day) => day.date >= windowStart)
  // A search hit older than the window opens the full history
  const anchoredOld = !!anchor && anchor.startsWith('day-') && anchor.slice(4) < windowStart
  const [showAll, setShowAll] = useState(anchoredOld)
  const visibleDays = showAll ? days : recentDays

  const stats = [
    { label: ui.studyLogThisWeek, value: formatDuration(weekMinutes), title: formatExactMinutes(weekMinutes), accent: true },
    { label: ui.studyLogTotal, value: formatDuration(totalMinutes), title: formatExactMinutes(totalMinutes) },
    { label: ui.studyLogSessions, value: String(entries.length) },
    { label: ui.studyLogDays, value: String(days.length) },
  ]

  return (
    <DocBody>
      <DocTitle
        title={ui.studyLogHeading}
        kicker={
          <span className="flex flex-wrap items-center gap-x-3">
            <span>{ui.studyLogSource}</span>
            <span className="inline-flex items-center gap-1.5 uppercase">
              <span
                aria-hidden="true"
                className={feed.status === 'ready' ? 'lamp live-dot' : 'inline-block h-1 w-1 bg-muted'}
              />
              {feed.status === 'ready' ? 'live' : feed.status}
            </span>
          </span>
        }
      >
        <p className="prose-body mt-5 text-muted">{ui.studyLogLead}</p>
      </DocTitle>

      {feed.status === 'loading' && <p className="font-mono text-xs text-muted">{ui.studyLogLoading}</p>}
      {feed.status === 'error' && <p className="font-mono text-xs text-muted">{ui.studyLogError}</p>}
      {feed.status === 'ready' && entries.length === 0 && <p className="font-mono text-xs text-muted">{ui.studyLogEmpty}</p>}

      {entries.length > 0 && (
        <>
          {/* Headline figures */}
          <dl className="grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label} className="mount px-4 py-4">
                <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">{stat.label}</dt>
                <dd title={stat.title} className={`mt-2 font-pixel text-[20px] leading-none tabular-nums ${stat.accent ? 'text-accent' : 'text-fg'}`}>
                  {stat.value}
                </dd>
                {stat.accent && weekChange !== null && (
                  <dd className="mt-2 font-mono text-[10px] tabular-nums text-muted">
                    {weekChange >= 0 ? '▲' : '▼'} {Math.abs(weekChange)}% {ui.vsLastWeek}
                  </dd>
                )}
              </div>
            ))}
          </dl>

          {/* Last 7 days, one bar per day */}
          <SectionHeading>{ui.studyLogLast7Days}</SectionHeading>
          <ol className="space-y-1.5">
            {chartDays.map((day) => (
              <li key={day.key} title={formatExactMinutes(day.minutes)} className="grid grid-cols-[5.5rem_1fr_3.5rem] items-center gap-3 font-mono text-[11px] tabular-nums">
                <span className={day.isToday ? 'text-accent' : 'text-muted'}>
                  {day.isToday ? ui.studyLogToday : day.date.toLocaleDateString(locale, { weekday: 'short' })} {formatMonthDay(day.date)}
                </span>
                <span className="h-2 border-l border-line">
                  <span
                    className={`block h-full ${day.isToday ? 'bg-accent' : 'bg-muted'}`}
                    style={{ width: `${(day.minutes / maxChartMinutes) * 100}%` }}
                  />
                </span>
                <span className={`text-right ${day.minutes ? 'text-fg' : 'text-muted'}`}>{day.minutes ? formatDuration(day.minutes) : '—'}</span>
              </li>
            ))}
          </ol>

          {/* This week by category */}
          <SectionHeading aside={week ? `${formatMonthDay(week.start)} – ${formatMonthDay(week.end)}` : undefined}>
            {ui.studyLogByCategory}
          </SectionHeading>
          {weekCategories.length === 0 ? (
            <p className="font-mono text-xs text-muted">{ui.studyLogWeekEmpty}</p>
          ) : (
            <ul className="space-y-3">
              {weekCategories.map((category) => (
                <li key={category.code} title={`${category.name} · ${formatExactMinutes(category.minutes)}`}>
                  <div className="flex items-baseline font-mono text-xs text-fg">
                    <span className="tracking-wider">{category.code}</span>
                    <span className="ml-2 text-[11px] text-muted">{formatSessions(category.sessions, lang)}</span>
                    <span className="leader" aria-hidden="true" />
                    <span className="tabular-nums">{formatDuration(category.minutes)}</span>
                  </div>
                  <div className="mt-1.5 h-px bg-line">
                    <div className="h-full bg-muted" style={{ width: `${(category.minutes / maxCategoryMinutes) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}

          {/* Daily log */}
          <SectionHeading>{ui.studyLogDailyLog}</SectionHeading>
          {visibleDays.length === 0 && <p className="font-mono text-xs text-muted">{ui.studyLogRecentEmpty}</p>}
          <ol className="divide-y divide-line border-y border-line">
            {visibleDays.map((day) => {
              const date = parseDay(day.date)
              const previous = minutesOnDay(entries, new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1))
              const delta = day.minutes - previous
              return (
                <li key={day.date} id={`day-${day.date}`} className="scroll-mt-16 py-3 font-mono text-xs">
                  <div className="flex items-baseline gap-3 tabular-nums">
                    <time dateTime={day.date} className="text-fg">
                      {day.date}
                    </time>
                    <span className="text-muted">{date.toLocaleDateString(locale, { weekday: 'short' })}</span>
                    <span className="leader" aria-hidden="true" />
                    <span className="text-fg" title={formatExactMinutes(day.minutes)}>
                      {formatDuration(day.minutes)}
                    </span>
                    <span className={`w-12 text-right text-[11px] ${delta > 0 ? 'text-accent' : 'text-muted'}`}>
                      {delta === 0 ? '' : `${delta > 0 ? '▲' : '▼'}${formatDuration(Math.abs(delta))}`}
                    </span>
                  </div>
                  <ul className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-[11px] leading-relaxed text-body">
                    {day.categories.map((category) => (
                      <li
                        key={category.code}
                        className="whitespace-nowrap"
                        title={[`${category.name} · ${formatSessions(category.sessions, lang)} · ${formatExactMinutes(category.minutes)}`, ...category.topics].join('\n')}
                      >
                        <span className="text-fg">{category.code}</span> {formatDuration(category.minutes)}
                        {category.sessions > 1 && <span className="text-muted"> ×{category.sessions}</span>}
                      </li>
                    ))}
                  </ul>
                </li>
              )
            })}
          </ol>
          {days.length > recentDays.length && (
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              aria-expanded={showAll}
              className="group mt-4 font-pixel text-xs text-muted"
            >
              [<span className="text-fg transition-colors group-hover:text-accent">{showAll ? shell.showRecentDays : fill(shell.showAllDays, { n: days.length })}</span>]
            </button>
          )}
        </>
      )}
    </DocBody>
  )
}
