import { useCallback, useEffect, useState } from 'react'
import { blogPostsData } from '../data/blogPosts'
import type { CertImageKey } from '../data/translations'
import { coursesData, projectsData } from '../data/translations'

/*
 * Every view of the site is a route with a real URL (History API). Unknown paths fall back to the
 * palette. The virtual filesystem path shown in the header is derived from the same route.
 */

export type Route =
  | { view: 'root' }
  | { view: 'about' }
  | { view: 'course'; key: CertImageKey }
  | { view: 'trajectory' }
  | { view: 'projects' }
  | { view: 'project'; id: string }
  | { view: 'blog' }
  | { view: 'essay'; id: string }
  | { view: 'study-log' }
  | { view: 'contact' }

export const ROOT_DIR = 'rikuto-mikado-dev'

/** pythonBootcamp → python-bootcamp */
export function courseSlug(key: CertImageKey): string {
  return key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)
}

const courseKeys = coursesData.en.map((course) => course.imageKey)
const projectIds = new Set(projectsData.en.map((project) => project.id))
const essayIds = new Set(blogPostsData.en.map((post) => post.id))

export function parsePath(pathname: string): Route {
  const parts = pathname.split('/').filter(Boolean).map(decodeURIComponent)
  const [a, b, c] = parts
  if (parts.length === 0) return { view: 'root' }
  if (parts.length === 1) {
    if (a === 'about') return { view: 'about' }
    if (a === 'trajectory') return { view: 'trajectory' }
    if (a === 'projects') return { view: 'projects' }
    if (a === 'blog') return { view: 'blog' }
    if (a === 'study-log') return { view: 'study-log' }
    if (a === 'contact') return { view: 'contact' }
  }
  if (parts.length === 2) {
    if (a === 'projects' && projectIds.has(b)) return { view: 'project', id: b }
    if (a === 'blog' && essayIds.has(b)) return { view: 'essay', id: b }
    // Short form /courses/<slug> is accepted and canonicalised to /about/courses/<slug>
    if (a === 'courses') return parseCourse(b)
  }
  if (parts.length === 3 && a === 'about' && b === 'courses') return parseCourse(c)
  return { view: 'root' }
}

function parseCourse(slug: string): Route {
  const key = courseKeys.find((k) => courseSlug(k) === slug)
  return key ? { view: 'course', key } : { view: 'root' }
}

export function toPath(route: Route): string {
  switch (route.view) {
    case 'root':
      return '/'
    case 'course':
      return `/about/courses/${courseSlug(route.key)}`
    case 'project':
      return `/projects/${route.id}`
    case 'essay':
      return `/blog/${route.id}`
    default:
      return `/${route.view}`
  }
}

/** One level up: where `←` and `Esc` go. */
export function parentOf(route: Route): Route {
  switch (route.view) {
    case 'course':
      return { view: 'about' }
    case 'project':
      return { view: 'projects' }
    case 'essay':
      return { view: 'blog' }
    default:
      return { view: 'root' }
  }
}

/** True when `ancestor` lies on the `←` chain above `route` (so going there is moving up). */
export function isAncestor(ancestor: Route, route: Route): boolean {
  const target = toPath(ancestor)
  let current = route
  while (current.view !== 'root') {
    current = parentOf(current)
    if (toPath(current) === target) return true
  }
  return false
}

export interface PathSegment {
  label: string
  /** Ancestor segments are links; the last one is the current location */
  to?: Route
}

/**
 * The narrow-screen form of a segment: the project root becomes `~/`, extensions drop, and long
 * slugs keep only their last word (`why-our-generation-cannot-ignore-agi.md` → `agi`).
 */
export function shortLabel(label: string, index: number): string {
  if (index === 0) return '~/'
  if (label.endsWith('/')) return label
  const bare = label.replace(/\.(md|log|txt)$/, '')
  return bare.length > 16 ? bare.slice(bare.lastIndexOf('-') + 1) : bare
}

/** ../rikuto-mikado-dev/projects/typbox.md as clickable segments. */
export function pathSegments(route: Route): PathSegment[] {
  const root: PathSegment = { label: `${ROOT_DIR}/`, to: { view: 'root' } }
  switch (route.view) {
    case 'root':
      return [{ label: `${ROOT_DIR}/` }]
    case 'about':
      return [root, { label: 'about.md' }]
    case 'course':
      return [root, { label: 'about/', to: { view: 'about' } }, { label: 'courses/', to: { view: 'about' } }, { label: `${courseSlug(route.key)}.md` }]
    case 'trajectory':
      return [root, { label: 'trajectory.log' }]
    case 'projects':
      return [root, { label: 'projects/' }]
    case 'project':
      return [root, { label: 'projects/', to: { view: 'projects' } }, { label: `${route.id}.md` }]
    case 'blog':
      return [root, { label: 'blog/' }]
    case 'essay':
      return [root, { label: 'blog/', to: { view: 'blog' } }, { label: `${route.id}.md` }]
    case 'study-log':
      return [root, { label: 'study-log.log' }]
    case 'contact':
      return [root, { label: 'contact.txt' }]
  }
}

export function pathString(route: Route): string {
  return `../${pathSegments(route)
    .map((segment) => segment.label)
    .join('')}`
}

export function canonicalUrl(route: Route): string {
  return `${window.location.origin}${toPath(route)}`
}

export interface NavigateOptions {
  /** Element id to scroll to once the view has rendered */
  anchor?: string
}

/** How the latest route was reached: an in-app link, or the browser's Back/Forward. */
export type NavKind = 'push' | 'pop'

/** The current route, kept in sync with the address bar and browser Back/Forward. */
export function useRouter() {
  const [state, setState] = useState<{ route: Route; anchor?: string; key: number; kind: NavKind }>(() => ({
    route: parsePath(window.location.pathname),
    key: 0,
    kind: 'push',
  }))

  // Canonicalise the address on first load (unknown paths fall back to /)
  useEffect(() => {
    // Scroll positions are restored per route by App's scroll memory, not by the browser
    window.history.scrollRestoration = 'manual'
    const path = toPath(parsePath(window.location.pathname))
    if (path !== window.location.pathname) window.history.replaceState(null, '', path)
  }, [])

  useEffect(() => {
    const onPop = () => setState((prev) => ({ route: parsePath(window.location.pathname), key: prev.key + 1, kind: 'pop' }))
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const navigate = useCallback((route: Route, options: NavigateOptions = {}) => {
    const path = toPath(route)
    if (path !== window.location.pathname) window.history.pushState(null, '', path)
    setState((prev) => ({ route, anchor: options.anchor, key: prev.key + 1, kind: 'push' }))
  }, [])

  return { route: state.route, anchor: state.anchor, navKey: state.key, navKind: state.kind, navigate }
}
