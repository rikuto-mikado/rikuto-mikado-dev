import { useId } from 'react'

/**
 * The site emblem's inner glyph (from public/site_icon.svg, without its cream tile): an arch over
 * a core dot. Pure monochrome from theme tokens; in dark mode the white core carries a soft glow.
 */
export default function BrandMark({ className = '' }: { className?: string }) {
  const glowId = `mark-glow-${useId().replace(/:/g, '')}`
  return (
    <svg viewBox="128 144 256 240" aria-hidden="true" focusable="false" className={className}>
      <defs>
        <filter id={glowId} x="-150%" y="-150%" width="400%" height="400%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="22" result="blur" />
          <feFlood className="glow" />
          <feComposite in2="blur" operator="in" result="halo" />
          <feMerge>
            <feMergeNode in="halo" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <path className="arch" d="M 176 352 L 176 256 A 80 80 0 0 1 336 256 L 336 352" fill="none" strokeWidth="36" strokeLinecap="square" />
      <circle className="core" cx="256" cy="256" r="32" filter={`url(#${glowId})`} />
    </svg>
  )
}
