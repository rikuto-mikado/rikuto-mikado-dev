import { useCallback, useEffect, useRef, useState } from 'react'
import { isTypingTarget } from '../lib/clipboard'

/**
 * ↑/↓ move a highlight through an index list and Enter opens it.
 * Nothing is highlighted until the keyboard is used, so mouse visitors never see a stray marker.
 * Only keyboard moves scroll the highlighted row into view: scrolling on hover would move rows under
 * a still pointer, change the hover target and loop into jitter.
 */
export function useListKeys(count: number, onOpen: (index: number) => void) {
  const [active, setActive] = useState(-1)
  const activeRef = useRef(active)
  const onOpenRef = useRef(onOpen)
  const fromKeyboardRef = useRef(false)

  useEffect(() => {
    activeRef.current = active
    onOpenRef.current = onOpen
  })

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || isTypingTarget(event.target)) return
      const target = event.target as HTMLElement | null
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        fromKeyboardRef.current = true
        setActive((i) => Math.min(count - 1, i + 1))
      } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        fromKeyboardRef.current = true
        setActive((i) => Math.max(0, i - 1))
      } else if (event.key === 'Enter' && activeRef.current >= 0 && !target?.closest('a, button')) {
        event.preventDefault()
        onOpenRef.current(activeRef.current)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [count])

  useEffect(() => {
    if (active < 0 || !fromKeyboardRef.current) return
    fromKeyboardRef.current = false
    document.querySelector(`[data-row="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active])

  // Pointer hover and focus: highlight without scrolling (focus already brings its row into view)
  const setFromPointer = useCallback((index: number) => {
    fromKeyboardRef.current = false
    setActive(index)
  }, [])

  return { active, setActive: setFromPointer }
}
