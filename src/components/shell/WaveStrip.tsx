import { useEffect, useRef } from 'react'

/*
 * Mobile home: a full-bleed wave field filling the space between the identity block and the
 * pillars — the desktop wave field scaled down. The parent gives it whatever height is left on the
 * first screen (48px at least); the canvas fills that box absolutely and follows it with a
 * ResizeObserver.
 *
 * Density stays constant at any height: about one line per 23px (4 lines at 48px, 7 at 155px, up
 * to 14). Lines join in a fixed priority (front heroes first), then sit in evenly spaced lanes in
 * their own vertical order. Each sweeps 1.2–2.2 lanes with its own frequency, phase and opposing
 * drift, so neighbours weave and cross instead of running in parallel. The sweep is capped by the
 * distance to the nearest edge (plus a 3px clamp as a backstop), so strokes never clip; the
 * outermost lanes flatten out and frame the field. Ends fade out horizontally, and top and bottom
 * dissolve into the page.
 *
 * Pure monochrome tiers (dark: white / silver / light zinc; light: ink / charcoal / graphite); only
 * the front tier glows. 30 fps, paused off-screen or in a hidden tab; reduced motion draws one
 * still frame.
 */

type Tier = 'front' | 'mid' | 'back'

/** Monochrome tier inks, matching the desktop wave field */
const INK: Record<'dark' | 'light', Record<Tier, string>> = {
  dark: { front: '#ffffff', mid: '#d4d4d8', back: '#a1a1aa' }, // back: light zinc, so the thinnest lines still read on the dark page
  light: { front: '#141416', mid: '#27272a', back: '#52525b' },
}

interface Line {
  tier: Tier
  rank: number // join priority: a field of n lines draws ranks 0 … n-1
  order: number // vertical position among the lines drawn (lanes, top → bottom)
  sweep: number // primary amplitude, in lanes
  ripple: number // secondary amplitude, in lanes
  freq: [number, number] // cycles across the width
  speed: [number, number] // radians per second (sign = drift direction)
  phase: number
}

const LINES: Line[] = [
  { tier: 'front', rank: 0, order: 6, sweep: 2.2, ripple: 0.3, freq: [0.65, 2.7], speed: [0.48, -0.66], phase: 0.3 },
  { tier: 'mid', rank: 1, order: 4, sweep: 2, ripple: 0.3, freq: [1.05, 3.3], speed: [-0.42, 0.58], phase: 2.1 },
  { tier: 'mid', rank: 2, order: 9, sweep: 1.9, ripple: 0.35, freq: [1.45, 2.2], speed: [0.36, -0.5], phase: 4.4 },
  { tier: 'back', rank: 3, order: 2, sweep: 1.7, ripple: 0.35, freq: [1.85, 3.9], speed: [-0.31, 0.44], phase: 1.2 },
  { tier: 'back', rank: 4, order: 11, sweep: 1.6, ripple: 0.4, freq: [2.3, 4.4], speed: [0.27, -0.4], phase: 5.5 },
  { tier: 'front', rank: 5, order: 3, sweep: 2, ripple: 0.3, freq: [0.5, 2.4], speed: [-0.44, 0.6], phase: 2.8 },
  { tier: 'front', rank: 6, order: 10, sweep: 2, ripple: 0.3, freq: [0.75, 2.1], speed: [0.4, -0.58], phase: 4.9 },
  { tier: 'mid', rank: 7, order: 7, sweep: 1.8, ripple: 0.3, freq: [0.85, 2.9], speed: [0.33, -0.47], phase: 5.9 },
  { tier: 'back', rank: 8, order: 5, sweep: 1.5, ripple: 0.35, freq: [1.6, 3.6], speed: [-0.24, 0.36], phase: 3.3 },
  { tier: 'mid', rank: 9, order: 0, sweep: 1.6, ripple: 0.3, freq: [1.25, 3.5], speed: [-0.39, 0.55], phase: 1.7 },
  { tier: 'back', rank: 10, order: 12, sweep: 1.4, ripple: 0.4, freq: [2.6, 4.8], speed: [0.29, -0.46], phase: 0.6 },
  { tier: 'mid', rank: 11, order: 13, sweep: 1.6, ripple: 0.3, freq: [1.15, 3.1], speed: [0.37, -0.52], phase: 3.8 },
  { tier: 'back', rank: 12, order: 1, sweep: 1.3, ripple: 0.35, freq: [2.05, 4.1], speed: [0.26, -0.38], phase: 5.1 },
  { tier: 'back', rank: 13, order: 8, sweep: 1.2, ripple: 0.4, freq: [1.7, 4.6], speed: [-0.28, 0.42], phase: 2.5 },
]

/** Stroke weight, opacity and glow per tier; painted back → front */
const TIER: Record<Tier, { alpha: number; width: number; glow: number; paint: number }> = {
  back: { alpha: 0.46, width: 0.85, glow: 0, paint: 0 },
  mid: { alpha: 0.56, width: 1, glow: 0, paint: 1 },
  front: { alpha: 0.88, width: 1.25, glow: 4, paint: 2 },
}

/** Pixels per line: sets how many lines a given height carries */
const LANE = 23
const MIN_LINES = 4
/** Keep every stroke a few pixels inside the field */
const CLEAR = 3
/** Top / bottom dissolve, in px (scaled down on a short field) */
const FADE_Y = 18

const TAU = Math.PI * 2

interface Placed {
  line: Line
  base: number // px
  amp: number // px
  ripple: number // px
}

/** Choose how many lines fit, put them in evenly spaced lanes, and cap each sweep at the edges */
function layout(height: number): Placed[] {
  const n = Math.max(MIN_LINES, Math.min(LINES.length, Math.round(height / LANE)))
  const chosen = LINES.filter((line) => line.rank < n).sort((a, b) => a.order - b.order)
  const lane = (height - 2 * CLEAR) / n
  return chosen
    .map((line, i) => {
      const base = CLEAR + lane * (i + 0.5)
      const room = Math.min(base, height - base) - CLEAR
      const ripple = Math.min(line.ripple * lane, room * 0.3)
      return { line, base, ripple, amp: Math.max(0, Math.min(line.sweep * lane, room - ripple)) }
    })
    .sort((a, b) => TIER[a.line.tier].paint - TIER[b.line.tier].paint)
}

/** Fills its box: the parent sets the size (`className`), and the canvas follows it */
export default function WaveStrip({ className = 'h-12' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const start = performance.now() - 20_000
    let width = 0
    let height = 0
    let raf = 0
    let last = 0
    let visible = true
    let ink = INK.dark
    let placed: Placed[] = []

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ink = INK[document.documentElement.classList.contains('dark') ? 'dark' : 'light']
      placed = layout(height)
    }

    const fadeOut = (gradient: CanvasGradient, edge: number) => {
      gradient.addColorStop(0, 'rgba(0, 0, 0, 0)')
      gradient.addColorStop(edge, 'rgba(0, 0, 0, 1)')
      gradient.addColorStop(1 - edge, 'rgba(0, 0, 0, 1)')
      gradient.addColorStop(1, 'rgba(0, 0, 0, 0)')
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, width, height)
    }

    const draw = (now: number) => {
      if (!width || !height) return
      const t = (now - start) / 1000
      ctx.clearRect(0, 0, width, height)
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.globalCompositeOperation = 'source-over'
      for (const { line, base, amp, ripple } of placed) {
        const style = TIER[line.tier]
        ctx.strokeStyle = ink[line.tier]
        ctx.globalAlpha = style.alpha
        ctx.lineWidth = style.width
        ctx.shadowColor = ink[line.tier]
        ctx.shadowBlur = style.glow
        ctx.beginPath()
        for (let x = 0; x <= width + 4; x += 4) {
          const w = x / width
          let y = base
          y += amp * Math.sin(TAU * w * line.freq[0] + t * line.speed[0] + line.phase)
          y += ripple * Math.sin(TAU * w * line.freq[1] + t * line.speed[1] + line.phase * 2)
          y = Math.min(height - CLEAR, Math.max(CLEAR, y))
          if (x === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.stroke()
      }
      ctx.globalAlpha = 1
      ctx.shadowBlur = 0
      // Dissolve into the page: soft ends at the screen edges, then top and bottom
      ctx.globalCompositeOperation = 'destination-in'
      fadeOut(ctx.createLinearGradient(0, 0, width, 0), 0.1)
      fadeOut(ctx.createLinearGradient(0, 0, 0, height), Math.min(0.25, FADE_Y / height))
      ctx.globalCompositeOperation = 'source-over'
    }

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      if (now - last < 32) return
      last = now
      draw(now)
    }

    const sync = () => {
      cancelAnimationFrame(raf)
      resize()
      if (reduced.matches) draw(start + 20_000)
      else if (visible && !document.hidden) raf = requestAnimationFrame(loop)
      else draw(performance.now())
    }

    // The theme flips with the class on <html>
    const themeWatch = new MutationObserver(sync)
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    io.observe(canvas)
    // Follows the flexible field (and so the viewport) without a window listener
    const sizeWatch = new ResizeObserver(sync)
    sizeWatch.observe(canvas)

    sync()
    document.addEventListener('visibilitychange', sync)
    reduced.addEventListener('change', sync)
    return () => {
      cancelAnimationFrame(raf)
      themeWatch.disconnect()
      io.disconnect()
      sizeWatch.disconnect()
      document.removeEventListener('visibilitychange', sync)
      reduced.removeEventListener('change', sync)
    }
  }, [])

  return (
    <div aria-hidden="true" className={`relative ${className}`}>
      <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" />
    </div>
  )
}
