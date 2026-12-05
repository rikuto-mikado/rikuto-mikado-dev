import type { ReactNode } from 'react'
import { useState } from 'react'
import type { Route } from '../../lib/router'
import { pad2 } from '../../lib/content'
import Link from '../shell/Link'

/*
 * The small vocabulary every document is written in: title block, section heading, spec table,
 * mounted figure, index row and prev/next links. Views compose these and nothing else.
 */

export function DocBody({ children }: { children: ReactNode }) {
  return <article className="px-5 pb-16 pt-7 sm:px-10 sm:py-10">{children}</article>
}

interface DocTitleProps {
  title: string
  kicker?: ReactNode
  aside?: ReactNode
  children?: ReactNode
}

export function DocTitle({ title, kicker, aside, children }: DocTitleProps) {
  return (
    <header className="mb-8">
      <div className="flex items-baseline justify-between gap-6">
        <h1 data-doc-title tabIndex={-1} className="font-pixel text-[20px] leading-[1.35] text-fg outline-none focus:outline-none">
          {title}
        </h1>
        {aside && <span className="shrink-0 font-mono text-xs tabular-nums text-muted">{aside}</span>}
      </div>
      {kicker && <p className="mt-2 font-mono text-xs leading-relaxed text-muted">{kicker}</p>}
      {children}
    </header>
  )
}

export function SectionHeading({ id, children, aside }: { id?: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <div id={id} className="mt-12 mb-5 flex scroll-mt-16 items-baseline justify-between gap-4 border-t border-line pt-8">
      <h2 className="font-pixel text-xs text-fg">{children}</h2>
      {aside && <span className="font-mono text-[11px] text-muted">{aside}</span>}
    </div>
  )
}

export function SpecTable({ rows }: { rows: [label: string, value: ReactNode][] }) {
  return (
    <dl className="mount border border-line px-4">
      {rows.map(([label, value], i) => (
        <div
          key={label}
          className={`grid grid-cols-[6.5rem_1fr] gap-x-4 py-2.5 sm:grid-cols-[9rem_1fr] ${i > 0 ? 'border-t border-line-soft' : ''}`}
        >
          <dt className="pt-px font-mono text-[11px] uppercase tracking-wider text-muted">{label}</dt>
          <dd className="min-w-0 break-words font-mono text-[13px] leading-relaxed text-fg">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

interface MediaProps {
  src?: string
  alt: string
  /** Strict ratio class, e.g. aspect-[16/9], aspect-[160/83], aspect-[4/3], aspect-square */
  ratio: string
  /** cover crops to fill; contain centres the whole image on a padded mount (certificates) */
  fit?: 'cover' | 'contain'
  /** object-position for cover crops, e.g. object-top for the portrait */
  position?: string
  /** Pixel caption under the frame (`fig.01 — cover.webp`) */
  caption?: string
  /** Standalone images can be focused or tapped to lift the veil (images inside links lift on hover) */
  inspectable?: boolean
  className?: string
  eager?: boolean
}

/**
 * A ratio-locked image in a 0-radius, 1px-bordered elevated frame with the shared photo treatment
 * (see `.photo` in index.css). Without a source it renders a quiet placeholder.
 */
export function Media({ src, alt, ratio, fit = 'cover', position = 'object-center', caption, inspectable, className = '', eager }: MediaProps) {
  const [inspect, setInspect] = useState(false)
  const frame = (
    <div
      className={`photo mount overflow-hidden border border-line ${fit === 'contain' ? 'p-3' : ''} ${caption ? '' : className}`}
      data-inspect={inspect ? 'true' : undefined}
      {...(inspectable ? { tabIndex: 0, onClick: () => setInspect((v) => !v), onBlur: () => setInspect(false) } : {})}
    >
      <div className={`relative w-full overflow-hidden ${ratio}`}>
        {src ? (
          <>
            <img
              src={src}
              alt={alt}
              loading={eager ? 'eager' : 'lazy'}
              decoding="async"
              className={`absolute inset-0 h-full w-full ${fit === 'contain' ? 'object-contain' : `object-cover ${position}`}`}
            />
            <span aria-hidden="true" className="veil" />
            <span aria-hidden="true" className="vignette" />
          </>
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[repeating-linear-gradient(135deg,var(--c-line-soft)_0_1px,transparent_1px_9px)]"
          />
        )}
      </div>
    </div>
  )
  if (!caption) return frame
  return (
    <figure className={className}>
      {frame}
      <figcaption className="mt-2 text-left font-pixel text-[10.5px] text-muted">{caption}</figcaption>
    </figure>
  )
}

interface FigureProps {
  src: string
  alt: string
  caption: string
  ratio: string
  fit?: 'cover' | 'contain'
  position?: string
  /** Click toggles between `narrowClass` and the full frame width */
  zoomable?: boolean
  narrowClass?: string
  zoomLabels?: { zoomIn: string; zoomOut: string }
  className?: string
}

/** A mounted figure with a pixel caption (`fig.01 — cover.webp`). */
export function Figure({ src, alt, caption, ratio, fit, position, zoomable, narrowClass = 'max-w-[520px]', zoomLabels, className = '' }: FigureProps) {
  const [isWide, setIsWide] = useState(false)

  return (
    <figure className={`${isWide || !zoomable ? 'max-w-full' : narrowClass} ${className}`}>
      {zoomable ? (
        <button
          type="button"
          onClick={() => setIsWide((prev) => !prev)}
          aria-label={isWide ? zoomLabels?.zoomOut : zoomLabels?.zoomIn}
          aria-pressed={isWide}
          className={`block w-full ${isWide ? 'cursor-zoom-out' : 'cursor-zoom-in'}`}
        >
          {/* The button holds focus, so the veil lifts while it is pressed open */}
          <Media src={src} alt={alt} ratio={ratio} fit={fit} position={position} eager />
        </button>
      ) : (
        <Media src={src} alt={alt} ratio={ratio} fit={fit} position={position} inspectable eager />
      )}
      <figcaption className="mt-2 text-left font-pixel text-[11px] text-muted">{caption}</figcaption>
    </figure>
  )
}

interface RowProps {
  to: Route
  anchor?: string
  index?: number
  /** Two-digit number shown before the row (01, 02, …) */
  num?: number
  /** Leading media, e.g. a thumbnail */
  lead?: ReactNode
  isActive?: boolean
  onHover?: () => void
  onFocus?: () => void
  children: ReactNode
}

/** One clickable line in an index list; single click opens. The active row lifts onto a mount with a glowing bar. */
export function Row({ to, anchor, index, num, lead, isActive, onHover, onFocus, children }: RowProps) {
  return (
    <li>
      <Link
        to={to}
        anchor={anchor}
        data-row={index}
        data-active={isActive ? 'true' : undefined}
        onMouseMove={onHover}
        onFocus={onFocus}
        className="bar tap-invert group -mx-3 flex scroll-mt-14 items-center gap-3 px-3 py-2.5 transition-colors duration-100"
      >
        {num !== undefined && (
          <span aria-hidden="true" className="w-6 shrink-0 font-pixel text-[10px]">
            <span className={isActive ? 'punch' : 'text-muted transition-colors duration-100 group-hover:text-accent'}>{pad2(num)}</span>
          </span>
        )}
        {lead}
        <span className="min-w-0 flex-1">{children}</span>
        <span
          aria-hidden="true"
          className={`shrink-0 font-mono text-xs transition-colors duration-100 group-hover:text-fg ${isActive ? 'text-fg' : 'text-muted'}`}
        >
          →
        </span>
      </Link>
    </li>
  )
}

export function ParentRow({ to }: { to: Route }) {
  return (
    <li>
      <Link to={to} className="-mx-3 flex items-center gap-3 px-3 py-2 font-mono text-[13px] text-muted transition-colors duration-100 hover:text-fg">
        <span className="w-3" aria-hidden="true" />
        ../
      </Link>
    </li>
  )
}

interface PrevNextProps {
  prev?: { to: Route; label: string; caption: string }
  next?: { to: Route; label: string; caption: string }
}

export function PrevNext({ prev, next }: PrevNextProps) {
  if (!prev && !next) return null
  return (
    <nav className="mt-14 grid grid-cols-2 gap-6 border-t border-line pt-6">
      <div>
        {prev && (
          <Link to={prev.to} className="group block">
            <span className="font-mono text-[11px] text-muted">← {prev.caption}</span>
            <span className="mt-1 block text-sm leading-snug text-body transition-colors group-hover:text-fg">{prev.label}</span>
          </Link>
        )}
      </div>
      <div className="text-right">
        {next && (
          <Link to={next.to} className="group block">
            <span className="font-mono text-[11px] text-muted">{next.caption} →</span>
            <span className="mt-1 block text-sm leading-snug text-body transition-colors group-hover:text-fg">{next.label}</span>
          </Link>
        )}
      </div>
    </nav>
  )
}

export function ExternalLink({ href, children, hint }: { href: string; children: ReactNode; hint: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="font-mono text-[13px] text-fg underline decoration-line underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
    >
      {children} <span aria-hidden="true">↗</span>
      <span className="sr-only"> ({hint})</span>
    </a>
  )
}
