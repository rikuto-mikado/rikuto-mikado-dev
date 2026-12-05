import type { Ref } from 'react'
import { useEffect } from 'react'
import type { ShellText } from '../../data/shellText'
import { pad2 } from '../../lib/content'
import type { GroupKey, SearchItem } from '../../lib/search'
import { BracketButton } from './Controls'
import Link from './Link'
import SearchResults from './SearchResults'

interface SearchOverlayProps {
  shell: ShellText
  inputRef: Ref<HTMLInputElement>
  query: string
  onQuery: (value: string) => void
  groups: { group: GroupKey; items: SearchItem[] }[]
  active: number
  onActivate: (index: number) => void
  pillars: SearchItem[]
  onClose: () => void
}

/**
 * Mobile search: a full-screen sheet opened from the top bar's [ / ]. The input sits where the
 * top bar was; below it, the six pillars as quick jumps until a query is typed, then live results
 * across every section, project, essay, credential and study-log day. The page behind stays put.
 */
export default function SearchOverlay({ shell, inputRef, query, onQuery, groups, active, onActivate, pillars, onClose }: SearchOverlayProps) {
  const isSearching = query.trim().length > 0
  const results = groups.flatMap((g) => g.items)

  // Hold the page still underneath while the sheet is open
  useEffect(() => {
    const root = document.documentElement
    const previous = root.style.overflow
    root.style.overflow = 'hidden'
    return () => {
      root.style.overflow = previous
    }
  }, [])

  return (
    <div role="dialog" aria-modal="true" aria-label={shell.searchLabel} className="fixed inset-0 z-50 flex flex-col bg-solid text-fg animate-fade-in md:hidden">
      <form
        role="search"
        onSubmit={(event) => event.preventDefault()}
        className="chrome-top shrink-0 border-b border-line pt-[env(safe-area-inset-top)]"
      >
        <div className="flex h-12 items-center gap-2.5 pl-4 pr-2">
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
            aria-activedescendant={isSearching && results.length ? `opt-${active}` : undefined}
            aria-autocomplete="list"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="go"
            type="search"
            className="h-full min-w-0 flex-1 appearance-none bg-transparent font-mono text-base text-fg outline-none placeholder:font-pixel placeholder:text-xs placeholder:text-muted [&::-webkit-search-cancel-button]:hidden"
          />
          <BracketButton onClick={onClose} aria-label={shell.closeSearch} title={shell.closeSearch}>
            ×
          </BracketButton>
        </div>
      </form>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]">
        {isSearching ? (
          <SearchResults shell={shell} query={query} groups={groups} active={active} onActivate={onActivate} onOpen={onClose} />
        ) : (
          <nav aria-label={shell.jumpTo} className="px-5 py-6">
            <p className="pb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">{shell.jumpTo}</p>
            <ul className="border-t border-line">
              {pillars.map((item, index) => (
                <li key={item.id} className="border-b border-line">
                  <Link to={item.route} className="tap-invert group flex min-h-[60px] items-center gap-4 px-2">
                    <span aria-hidden="true" className="w-6 shrink-0 font-pixel text-[11px] text-muted">
                      {pad2(index + 1)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-pixel text-[14px] uppercase tracking-wide text-fg">{item.label}</span>
                      <span className="mt-1 block truncate text-[12px] text-muted">{item.sub}</span>
                    </span>
                    <span aria-hidden="true" className="shrink-0 font-mono text-sm text-muted">
                      →
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </div>
  )
}
