import type { ReactNode, Ref } from 'react'
import type { ShellText } from '../../data/shellText'
import type { Route } from '../../lib/router'
import Link from './Link'

interface BottomBarProps {
  route: Route
  shell: ShellText
  inputRef: Ref<HTMLInputElement>
  query: string
  onQuery: (value: string) => void
  activeOption?: string
  copy: ReactNode
}

/**
 * Desktop bottom band: the command input, then contextual actions. Mobile has no bottom bar: search
 * lives behind the top bar's [ / ] overlay and [copy] / ← move into the sticky top bar.
 */
export default function BottomBar({ route, shell, inputRef, query, onQuery, activeOption, copy }: BottomBarProps) {
  const isRoot = route.view === 'root'
  const isSearching = query.trim().length > 0

  return (
    <div className="chrome-bottom relative z-10 hidden border-t border-line md:block">
      <div className="flex h-11 items-center gap-3 px-4">
        <span aria-hidden="true" className="font-pixel text-[13px] text-accent">
          &gt;
        </span>
        <input
          ref={inputRef}
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          placeholder={shell.searchPlaceholder}
          aria-label={shell.searchLabel}
          role="combobox"
          aria-expanded={isSearching}
          aria-controls="search-results"
          aria-activedescendant={isSearching ? activeOption : undefined}
          aria-autocomplete="list"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="go"
          className="h-full min-w-0 flex-1 bg-transparent font-mono text-[13px] text-fg outline-none placeholder:font-pixel placeholder:text-xs placeholder:text-muted focus-visible:outline-none"
        />
        {isSearching ? (
          <span className="shrink-0 font-mono text-[11px] text-muted">↑↓ · ↵ · esc</span>
        ) : isRoot ? (
          <span className="shrink-0 font-mono text-[11px] text-muted">{shell.paletteHints}</span>
        ) : (
          <div className="flex shrink-0 items-center gap-3">
            {copy}
            <Link
              to={{ view: 'root' }}
              aria-label={shell.close}
              title={shell.close}
              className="group inline-flex items-center justify-center px-1 py-2 font-pixel text-xs leading-none text-muted"
            >
              [<span className="text-fg transition-colors duration-100 group-hover:text-accent">×</span>]
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
