import { blogPostsData } from '../data/blogPosts'
import type { ShellText } from '../data/shellText'
import { fill } from '../data/shellText'
import type { Language, UiText } from '../data/translations'
import { coursesData, crossroadsRoutesData, projectsData, timelineEventsData } from '../data/translations'
import { sortEssays } from './content'
import type { Route } from './router'
import { courseSlug } from './router'
import type { StudyLogEntry } from './studyLog'
import { formatDuration } from './studyLog'

/*
 * The palette's index: the six pillars plus every nested item (projects, essays, credentials,
 * trajectory entries and study log sessions), searched with a small token + fuzzy scorer.
 */

export type GroupKey = 'sections' | 'projects' | 'essays' | 'credentials' | 'trajectory' | 'studyLog'

export interface SearchItem {
  id: string
  group: GroupKey
  /** Primary name, e.g. "projects" or "TYPBOX" */
  label: string
  /** Secondary description */
  sub: string
  route: Route
  anchor?: string
  /** Everything else worth matching against */
  haystack: string
}

/** The six pillars shown when the palette is empty. */
export function pillars(ui: UiText, shell: ShellText, lang: Language): SearchItem[] {
  const projects = projectsData[lang]
  const essays = blogPostsData[lang]
  const items: Omit<SearchItem, 'group'>[] = [
    { id: 'about', label: 'about', sub: ui.navAboutSub, route: { view: 'about' }, haystack: `${ui.navAbout} ${ui.aboutHeading}` },
    {
      id: 'trajectory',
      label: 'trajectory',
      sub: ui.navTrajectorySub,
      route: { view: 'trajectory' },
      haystack: `${ui.navTrajectory} ${ui.trajectoryHeading} roadmap career`,
    },
    {
      id: 'projects',
      label: 'projects',
      sub: `${fill(shell.works, { n: projects.length })} · ${ui.navProjectsSub}`,
      route: { view: 'projects' },
      haystack: `${ui.navProjects} works`,
    },
    {
      id: 'blog',
      label: 'blog',
      sub: `${fill(shell.essays, { n: essays.length })} · ${ui.navBlogSub}`,
      route: { view: 'blog' },
      haystack: `${ui.navBlog} essays writing`,
    },
    {
      id: 'study-log',
      label: 'study-log',
      sub: ui.navStudyLogSub,
      route: { view: 'study-log' },
      haystack: `${ui.navStudyLog} typbox sessions learning`,
    },
    {
      id: 'contact',
      label: 'contact',
      sub: ui.navContactSub,
      route: { view: 'contact' },
      haystack: `${ui.navContact} email github linkedin instagram spotify`,
    },
  ]
  return items.map((item) => ({ ...item, group: 'sections' }))
}

export function buildIndex(ui: UiText, shell: ShellText, lang: Language, studyLog: StudyLogEntry[]): SearchItem[] {
  const items: SearchItem[] = [
    ...pillars(ui, shell, lang),
    {
      id: 'credentials',
      group: 'sections',
      label: 'credentials',
      sub: ui.navLearningSub,
      route: { view: 'about' },
      anchor: 'credentials',
      haystack: `${ui.navLearning} courses certificates diploma`,
    },
  ]

  for (const project of projectsData[lang]) {
    items.push({
      id: `project:${project.id}`,
      group: 'projects',
      label: project.title,
      sub: `${project.category} · ${project.period}`,
      route: { view: 'project', id: project.id },
      haystack: `${project.id} ${project.description} ${project.stack.map((row) => row.value).join(' ')}`,
    })
  }

  for (const post of sortEssays(blogPostsData[lang])) {
    items.push({
      id: `essay:${post.id}`,
      group: 'essays',
      label: post.title,
      sub: `${post.date} · ${post.category}`,
      route: { view: 'essay', id: post.id },
      haystack: `${post.id} ${post.tags.join(' ')} ${post.excerpt}`,
    })
  }

  for (const course of coursesData[lang]) {
    items.push({
      id: `course:${course.imageKey}`,
      group: 'credentials',
      label: course.title,
      sub: `${course.platform} · ${course.hours} · ${course.date}`,
      route: { view: 'course', key: course.imageKey },
      haystack: `${courseSlug(course.imageKey)} ${course.instructor} ${course.category} ${course.note ?? ''}`,
    })
  }

  timelineEventsData[lang].forEach((event, index) => {
    items.push({
      id: `trajectory:${index}`,
      group: 'trajectory',
      label: event.title,
      sub: event.period,
      route: { view: 'trajectory' },
      anchor: `t-${index}`,
      haystack: `${event.category} ${event.location ?? ''} ${event.narrative} ${(event.details ?? []).join(' ')} ${event.phase?.title ?? ''}`,
    })
  })
  for (const route of crossroadsRoutesData[lang]) {
    items.push({
      id: `crossroads:${route.id}`,
      group: 'trajectory',
      label: route.title,
      sub: `${ui.crossroadsTitle} · ${route.id}`,
      route: { view: 'trajectory' },
      anchor: 'crossroads',
      haystack: `${route.timing} ${route.points.join(' ')}`,
    })
  }

  for (const entry of studyLog) {
    items.push({
      id: `log:${entry.id}`,
      group: 'studyLog',
      label: entry.topic || entry.category.name,
      sub: `${entry.date} · ${entry.category.code} · ${formatDuration(entry.duration_minutes)}`,
      route: { view: 'study-log' },
      anchor: `day-${entry.date}`,
      haystack: `${entry.category.name} ${entry.category.code}`,
    })
  }

  return items
}

const normalize = (value: string) => value.normalize('NFKC').toLowerCase()

/** Characters of `needle` appear in order within `hay` (typbox ← "tpbx"). */
function isSubsequence(needle: string, hay: string): boolean {
  let i = 0
  for (const ch of hay) {
    if (ch === needle[i]) i += 1
    if (i === needle.length) return true
  }
  return false
}

function scoreToken(token: string, label: string, sub: string, hay: string): number {
  if (label.startsWith(token)) return 100
  if (new RegExp(`(^|[\\s\\-/·(])${token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(label)) return 80
  if (label.includes(token)) return 60
  if (sub.includes(token)) return 40
  if (hay.includes(token)) return 25
  if (token.length >= 3 && isSubsequence(token, label)) return 10
  return 0
}

/** Matching items, best first; every token of the query must match somewhere. */
export function search(items: SearchItem[], query: string): SearchItem[] {
  const tokens = normalize(query).split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return []
  const scored: { item: SearchItem; score: number }[] = []
  for (const item of items) {
    const label = normalize(item.label)
    const sub = normalize(item.sub)
    const hay = normalize(item.haystack)
    let total = 0
    for (const token of tokens) {
      const score = scoreToken(token, label, sub, hay)
      if (score === 0) {
        total = 0
        break
      }
      total += score
    }
    if (total > 0) scored.push({ item, score: total })
  }
  return scored.sort((a, b) => b.score - a.score).map(({ item }) => item)
}

const GROUP_LIMIT: Record<GroupKey, number> = {
  sections: 7,
  projects: 6,
  essays: 7,
  credentials: 7,
  trajectory: 5,
  studyLog: 5,
}

/** Results grouped, groups ordered by their best hit (so ↵ opens the top match), each capped to stay compact. */
export function groupResults(results: SearchItem[]): { group: GroupKey; items: SearchItem[] }[] {
  const order = [...new Set(results.map((item) => item.group))]
  return order.map((group) => ({
    group,
    items: results.filter((item) => item.group === group).slice(0, GROUP_LIMIT[group]),
  }))
}
