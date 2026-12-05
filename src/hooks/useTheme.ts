import { useCallback, useEffect, useState } from 'react'

const STORAGE_KEY = 'theme'

// Dark is the signature default; light only when the visitor chose it
function getInitialIsDark(): boolean {
  if (typeof window === 'undefined') return true
  return localStorage.getItem(STORAGE_KEY) !== 'light'
}

/** Dark/light theme persisted to localStorage and mirrored as the `dark` class on <html>. */
export function useTheme() {
  const [isDark, setIsDark] = useState(getInitialIsDark)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, isDark ? 'dark' : 'light')
    document.documentElement.classList.toggle('dark', isDark)
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDark ? '#030304' : '#ecece8')
  }, [isDark])

  const toggleTheme = useCallback(() => setIsDark((prev) => !prev), [])

  return { isDark, toggleTheme }
}
