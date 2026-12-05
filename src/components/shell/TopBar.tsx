import type { ReactNode } from 'react'
import { useEffect, useRef } from 'react'
import type { ShellText } from '../../data/shellText'
import type { Route } from '../../lib/router'
import { parentOf, pathSegments, shortLabel } from '../../lib/router'
import BrandMark from './BrandMark'
import { BracketButton } from './Controls'
import Link from './Link'

interface TopBarProps {
  route: Route
  shell: ShellText
  /** Theme + language: always on desktop; on mobile only on the root view */
  controls: ReactNode
  /** Mobile only: `[copy]` for sub-views (desktop keeps it in the bottom bar) */
  copy: ReactNode
  /** Mobile only: opens the full-screen search overlay */
  onOpenSearch: () => void
  notice: string | null
}

/** Full path segment on desktop, its short `~/` form on narrow screens. */
function Label({ text, index }: { text: string; index: number }) {
  return (
    <>
      <span className="md:hidden">{shortLabel(text, index)}</span>
      <span className="hidden md:inline">{text}</span>
    </>
  )
}

/**
 * Top band. The brand mark (home) sits far left on every screen; nested views add a hairline and ←.
 * Desktop: the clickable path follows, theme + language on the right. Mobile: a sticky 48px
 * matte-glass bar — `~/` + [ / ] [theme] [en] on the root; ← + the compact path + [copy] [ / ]
 * everywhere else.
 */
export default function TopBar({ route, shell, controls, copy, onOpenSearch, notice }: TopBarProps) {
  const pathRef = useRef<HTMLElement>(null)
  const segments = pathSegments(route)
  const isRoot = route.view === 'root'

  // A long path scrolls sideways; keep the current file in view
  useEffect(() => {
    const el = pathRef.current
    if (el) el.scrollLeft = el.scrollWidth
  }, [route])

  return (
    <header className="chrome-top relative z-10 border-b border-line max-md:sticky max-md:top-0 max-md:z-30 max-md:pt-[env(safe-area-inset-top)] max-md:backdrop-blur-md">
      <div className="flex h-12 items-center gap-3 px-4 max-md:gap-2.5 md:h-11 md:px-4">
        <Link
          to={{ view: 'root' }}
          aria-label="Home"
          title="Home"
          className="brand-mark -ml-1.5 flex h-9 w-9 shrink-0 items-center justify-center md:-ml-1 md:h-7 md:w-7"
        >
          <BrandMark className="h-[18px] w-[18px] md:h-[17px] md:w-[17px]" />
        </Link>
        {!isRoot && (
          <>
            <span aria-hidden="true" className="-mx-0.5 h-4 w-px shrink-0 bg-line" />
            <Link
              to={parentOf(route)}
              aria-label={shell.back}
              title={shell.back}
              className="shrink-0 px-1 font-mono text-[13px] text-muted transition-colors duration-100 hover:text-accent max-md:-mx-2 max-md:flex max-md:h-10 max-md:w-9 max-md:items-center max-md:justify-center max-md:text-[16px] md:inline"
            >
              ←
            </Link>
          </>
        )}
        {notice ? (
          <p role="status" className="min-w-0 flex-1 truncate font-mono text-[11px] text-muted animate-fade-in">
            {notice}
          </p>
        ) : (
          <nav ref={pathRef} aria-label="Path" className="no-scrollbar min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-mono text-xs text-muted">
            <span aria-hidden="true" className="hidden md:inline">
              ../
            </span>
            {segments.map((segment, index) =>
              segment.to ? (
                <Link key={index} to={segment.to} className="transition-colors duration-100 hover:text-accent">
                  <Label text={segment.label} index={index} />
                </Link>
              ) : (
                <span key={index} aria-current="page" className="text-fg">
                  <Label text={segment.label} index={index} />
                </span>
              ),
            )}
          </nav>
        )}
        <div className="flex shrink-0 items-center gap-0.5 md:contents">
          {!isRoot && <span className="contents md:hidden">{copy}</span>}
          <BracketButton onClick={onOpenSearch} aria-label={shell.openSearch} title={shell.openSearch} aria-haspopup="dialog" className="md:hidden">
            /
          </BracketButton>
          <span className={isRoot ? 'contents' : 'contents max-md:hidden'}>{controls}</span>
        </div>
      </div>
    </header>
  )
}
