import type { Route } from './router'

/*
 * Each section keeps the same shell but breathes its own accent: the top-edge hairline and the
 * faint radial wash follow it, while the outer wave field stays cold monochrome. Dark mode stays
 * inside one phosphor-green family; light mode is monochrome paper, so its accent is the ink itself.
 */

export type Tint = 'root' | 'about' | 'trajectory' | 'projects' | 'blog' | 'study-log' | 'contact'

export const TINTS: Record<Tint, { dark: string; light: string }> = {
  // Dark: one phosphor family, each section a slightly different green. Light: monochrome ink.
  root: { dark: '#4ade80', light: '#141416' },
  about: { dark: '#86efac', light: '#141416' },
  trajectory: { dark: '#34d399', light: '#141416' },
  projects: { dark: '#6ee7b7', light: '#141416' },
  blog: { dark: '#4ade80', light: '#141416' },
  'study-log': { dark: '#34d399', light: '#141416' },
  contact: { dark: '#86efac', light: '#141416' },
}

export function tintOf(route: Route): Tint {
  switch (route.view) {
    case 'root':
      return 'root'
    case 'about':
    case 'course':
      return 'about'
    case 'trajectory':
      return 'trajectory'
    case 'projects':
    case 'project':
      return 'projects'
    case 'blog':
    case 'essay':
      return 'blog'
    case 'study-log':
      return 'study-log'
    case 'contact':
      return 'contact'
  }
}
