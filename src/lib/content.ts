import type { BlogPost } from '../data/blogPosts'
import { CONTACT_EMAIL } from '../config'
import { profileAttributes } from '../data/profile'
import type { SocialLink } from '../data/socialLinks'
import type {
  CourseItem,
  CrossroadsRoute,
  Language,
  ProjectItem,
  TimelineItem,
  UiText,
} from '../data/translations'

/*
 * Derived views of the content: sort orders, reading time, and the Markdown each document copies as.
 */

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

/** "Oct 2026" or "2026年10月" → 202610 (0 when the date cannot be read). */
export function monthStamp(date: string): number {
  const ja = date.match(/(\d{4})年(\d{1,2})月/)
  if (ja) return Number(ja[1]) * 100 + Number(ja[2])
  const en = date.match(/([A-Za-z]{3})[a-z]*\.?\s+(\d{4})/)
  if (en) return Number(en[2]) * 100 + MONTHS.indexOf(en[1].toLowerCase()) + 1
  return 0
}

/** Published essays, newest first (posts from the same month keep their written order). */
export function sortEssays(posts: BlogPost[]): BlogPost[] {
  return [...posts].sort((a, b) => monthStamp(b.date) - monthStamp(a.date))
}

export function readingMinutes(post: BlogPost, lang: Language): number {
  const text = post.paragraphs.join(' ')
  if (lang === 'ja') return Math.max(1, Math.round(text.length / 500))
  return Math.max(1, Math.round(text.split(/\s+/).length / 220))
}

/** Square crop of the 800 × 995 portrait: face sits naturally with comfortable headroom */
export const PORTRAIT_CROP = 'object-[50%_22%]'

/** 1 → "01" */
export const pad2 = (n: number) => String(n).padStart(2, '0')

export function figureName(kind: 'project' | 'cert' | 'blog', slug: string) {
  return `${kind}-${slug}.webp`
}

/* ─── Markdown ─────────────────────────────────────────────────────────────────────────────── */

export function essayMarkdown(post: BlogPost, url: string): string {
  return [
    `# ${post.title}`,
    `_${post.date} · ${post.category}_`,
    post.tags.map((tag) => `#${tag.replace(/\s+/g, '-')}`).join(' '),
    ...post.paragraphs,
    `— ${url}`,
  ].join('\n\n')
}

export function projectMarkdown(project: ProjectItem, url: string): string {
  const links = [`[GitHub](${project.githubUrl})`, project.demoUrl && `[Live demo](${project.demoUrl})`]
    .filter(Boolean)
    .join(' · ')
  return [
    `# ${project.title}`,
    `_${project.category} · ${project.period}_`,
    project.description,
    ['| Layer | Stack |', '| --- | --- |', ...project.stack.map((row) => `| ${row.label} | ${row.value} |`)].join('\n'),
    links,
    `— ${url}`,
  ].join('\n\n')
}

export function courseMarkdown(course: CourseItem, ui: UiText, url: string): string {
  const isDiploma = course.kind === 'diploma'
  const rows = [
    [isDiploma ? ui.institution : ui.instructor, course.instructor],
    ['Platform', course.platform],
    [ui.date, course.date],
    [ui.length, course.hours],
    course.certificateId ? [ui.certId, course.certificateId] : [ui.verification, course.verification ?? '—'],
  ]
  return [
    `# ${course.title}`,
    `_${isDiploma ? ui.diplomaAward : ui.certCompletion} · ${course.category}_`,
    rows.map(([label, value]) => `- **${label}:** ${value}`).join('\n'),
    course.note ?? '',
    `— ${url}`,
  ]
    .filter(Boolean)
    .join('\n\n')
}

export function aboutMarkdown(ui: UiText, courses: CourseItem[], url: string): string {
  const profile = profileAttributes
    .map(([name, value]) => `- **${name}:** ${Array.isArray(value) ? value.join(' · ') : value}`)
    .join('\n')
  return [
    `# ${ui.aboutHeading}`,
    `_${ui.heroBadge}_`,
    ui.heroLead,
    `> ${ui.aboutQuote}`,
    ui.aboutP1,
    ui.aboutP2,
    ui.aboutP3,
    `## ${ui.specialtiesLabel}`,
    `- ${ui.aboutBadge1}\n- ${ui.aboutBadge2}`,
    '## Profile',
    profile,
    `## ${ui.coursesHeading}`,
    courses.map((course) => `- ${course.title} (${course.platform}, ${course.date})`).join('\n'),
    `— ${url}`,
  ].join('\n\n')
}

export function trajectoryMarkdown(
  ui: UiText,
  events: TimelineItem[],
  routes: CrossroadsRoute[],
  url: string,
): string {
  const entries = [...events].reverse().flatMap((item) => [
    ...(item.phase ? [`## ${item.phase.title} (${item.phase.period})`] : []),
    [
      `### ${item.period} — ${item.title}`,
      `_${[item.category, item.duration, item.location].filter(Boolean).join(' · ')}_`,
      '',
      item.narrative,
      ...(item.details?.length ? ['', ...item.details.map((detail) => `- ${detail}`)] : []),
    ].join('\n'),
  ])
  const crossroads = routes.map(
    (route) => `### ${route.id}. ${route.title}\n_${route.timing}_\n\n${route.points.map((p) => `- ${p}`).join('\n')}`,
  )
  return [
    `# ${ui.trajectoryHeading}`,
    ui.trajectoryLead,
    ...entries,
    `## ${ui.crossroadsTitle}`,
    ui.crossroadsLead,
    ...crossroads,
    ui.crossroadsFooter,
    `— ${url}`,
  ].join('\n\n')
}

export function contactMarkdown(ui: UiText, links: SocialLink[], url: string): string {
  return [
    `# ${ui.lettersTitle}`,
    ui.lettersText,
    [`- **Email:** ${CONTACT_EMAIL}`, ...links.map((link) => `- **${link.name}:** ${link.url}`)].join('\n'),
    `— ${url}`,
  ].join('\n\n')
}

/** github.com/rikuto-mikado (no scheme, no query, no trailing slash). */
export function displayUrl(url: string): string {
  try {
    const { host, pathname } = new URL(url)
    return `${host.replace(/^www\./, '')}${pathname}`.replace(/\/$/, '')
  } catch {
    return url
  }
}
