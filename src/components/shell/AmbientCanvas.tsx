import { useEffect, useRef } from 'react'

/*
 * Outer canvas: the mobile wave field at desktop scale, with the same seven lines as the mobile
 * band (back · front · mid · front · mid · front · back, top → bottom) in evenly spaced lanes from the
 * top edge to the bottom edge. Each line sweeps with its own wavelength, phase and drift (neighbours
 * drift in opposite directions), so they weave and cross instead of running in parallel. Sweeps are
 * sized in px (one reference lane = 37px), not by the lane, so the waves keep their shape at any
 * window height.
 *   back  — 0.85px, quiet; frames the field top and bottom
 *   mid   — 1px, crisp
 *   front — 1.5px, bright, with a soft glow; three lines sweep wider
 * Pure monochrome: dark mode draws zinc → silver → white; light mode draws graphite → charcoal →
 * ink. No hue anywhere. Only the front tier uses shadowBlur.
 * The pointer (lerped for inertia) bends nearby lines away with a gentle ripple. Reduced motion
 * draws one still composition.
 * Desktop only: on mobile the device screen is the shell, so the canvas is hidden and idle.
 */

type Tier = 'back' | 'mid' | 'front'

interface Wave {
  tier: Tier
  base: number // px
  amp: number // px, primary sweep
  ripple: number // px, secondary ripple
  k: [number, number] // radians per px (primary, secondary)
  speed: [number, number] // radians per second (sign = drift direction)
  phase: [number, number]
  breath: number // phase of the slow alpha breathing
}

/** The seven lines, top → bottom: the same count and tier order as the mobile band */
const TIERS: Tier[] = ['back', 'front', 'mid', 'front', 'mid', 'front', 'back']
/** Reference lane (px) that sweeps and ripples are measured in */
const UNIT = 37

const STYLE: Record<Tier, { width: number; dark: [number, number]; light: [number, number]; push: number; paint: number }> = {
  back: { width: 0.85, dark: [0.2, 0.3], light: [0.1, 0.16], push: 0.45, paint: 0 },
  mid: { width: 1, dark: [0.26, 0.38], light: [0.14, 0.22], push: 0.75, paint: 1 },
  front: { width: 1.5, dark: [0.62, 0.82], light: [0.44, 0.6], push: 1, paint: 2 },
}

/** Per tier: primary wavelength (px), sweep (lanes) and drift speed (rad/s), each as [min, max] */
const SHAPE: Record<Tier, { wave: [number, number]; sweep: [number, number]; speed: [number, number] }> = {
  back: { wave: [380, 900], sweep: [1.2, 1.8], speed: [0.1, 0.2] },
  mid: { wave: [520, 1100], sweep: [1.5, 2.2], speed: [0.14, 0.26] },
  front: { wave: [900, 1500], sweep: [2.6, 3.4], speed: [0.16, 0.3] },
}

const TAU = Math.PI * 2
const STEP = 5 // px between samples
const RADIUS = 170 // cursor influence (px)
const PUSH = 42 // max displacement (px)

/** Deterministic 0–1 noise, so the field is the same composition on every load */
function noise(i: number, k: number) {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453
  return x - Math.floor(x)
}

const lerp = ([lo, hi]: [number, number], f: number) => lo + (hi - lo) * f

/** Spread the seven lines over the height in evenly spaced lanes, painted back → front */
function layout(height: number): Wave[] {
  const lane = height / TIERS.length
  const waves: Wave[] = TIERS.map((tier, i) => {
    const r = (k: number) => noise(i, k)
    const shape = SHAPE[tier]
    const base = lane * (i + 0.5)
    const ripple = UNIT * lerp([0.25, 0.4], r(1))
    // Outer lanes may run off the viewport edge a little, but never sweep wildly past it
    const room = Math.min(base, height - base) + UNIT
    const drift = i % 2 ? 1 : -1
    return {
      tier,
      base,
      ripple,
      amp: Math.min(UNIT * lerp(shape.sweep, r(2)), room),
      k: [TAU / lerp(shape.wave, r(3)), TAU / lerp([160, 340], r(4))],
      speed: [drift * lerp(shape.speed, r(5)), -drift * lerp([0.25, 0.45], r(6))],
      phase: [r(7) * TAU, r(8) * TAU],
      breath: r(9) * TAU,
    }
  })
  return waves.sort((a, b) => STYLE[a.tier].paint - STYLE[b.tier].paint)
}

type RGB = [number, number, number]

function hexToRgb(hex: string): RGB {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

const rgba = ([r, g, b]: RGB, a: number) => `rgba(${r | 0}, ${g | 0}, ${b | 0}, ${a})`

export default function AmbientCanvas({ isDark }: { isDark: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  // State that survives effect restarts (theme change), so nothing jumps
  const pointerRef = useRef({ x: -9999, y: -9999, tx: -9999, ty: -9999, presence: 0, target: 0 })
  const startRef = useRef(0)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const desktop = window.matchMedia('(min-width: 768px)')
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    // Dark: light zinc at the back (bright enough to read on obsidian), silver mid, pure white in
    // front. Light: graphite, charcoal, ink.
    const backInk: RGB = hexToRgb(isDark ? '#a1a1aa' : '#52525b')
    const ink: RGB = hexToRgb(isDark ? '#d4d4d8' : '#27272a')
    const frontInk: RGB = hexToRgb(isDark ? '#ffffff' : '#141416')
    const glow: RGB = isDark ? hexToRgb('#ffffff') : ink
    const pointer = pointerRef.current
    // Begin mid-drift rather than at phase zero
    if (!startRef.current) startRef.current = performance.now() - 40_000

    let width = 0
    let height = 0
    let raf = 0
    let waves: Wave[] = []

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      waves = layout(height)
    }

    const draw = (now: number, still: boolean) => {
      const t = (now - startRef.current) / 1000
      // Ease the pointer towards the cursor
      if (!still) {
        pointer.x += (pointer.tx - pointer.x) * 0.08
        pointer.y += (pointer.ty - pointer.y) * 0.08
        pointer.presence += (pointer.target - pointer.presence) * 0.05
      }
      const presence = still ? 0 : pointer.presence

      ctx.clearRect(0, 0, width, height)
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'

      waves.forEach((wave, wi) => {
        const style = STYLE[wave.tier]
        const [lo, hi] = isDark ? style.dark : style.light
        // Alpha breathes slowly within the tier's range
        const alpha = lo + (hi - lo) * (0.5 + 0.5 * Math.sin(t * 0.25 + wave.breath))

        if (wave.tier === 'front') {
          const gradient = ctx.createLinearGradient(0, 0, width, 0)
          gradient.addColorStop(0, rgba(ink, alpha * 0.55))
          gradient.addColorStop(0.45, rgba(frontInk, alpha))
          gradient.addColorStop(1, rgba(wi % 2 ? ink : frontInk, alpha * 0.7))
          ctx.strokeStyle = gradient
          ctx.shadowColor = rgba(glow, isDark ? 0.7 : 0.3)
          ctx.shadowBlur = isDark ? 12 : 6
        } else {
          ctx.strokeStyle = rgba(wave.tier === 'mid' ? ink : backInk, alpha)
          ctx.shadowBlur = 0
        }
        ctx.lineWidth = style.width

        ctx.beginPath()
        for (let x = -STEP; x <= width + STEP; x += STEP) {
          let y =
            wave.base +
            wave.amp * Math.sin(wave.k[0] * x + t * wave.speed[0] + wave.phase[0]) +
            wave.ripple * Math.sin(wave.k[1] * x + t * wave.speed[1] + wave.phase[1])

          if (presence > 0.001) {
            const dx = x - pointer.x
            const dy = y - pointer.y
            const dist2 = dx * dx + dy * dy
            if (dist2 < RADIUS * RADIUS * 9) {
              const falloff = Math.exp(-dist2 / (2 * RADIUS * RADIUS))
              const ripple = 1 + 0.22 * Math.sin(Math.sqrt(dist2) * 0.045 - t * 2.4)
              // Push away from the cursor, smoothly through dy = 0
              y += (dy / Math.sqrt(dy * dy + 900)) * PUSH * falloff * ripple * style.push * presence
            }
          }

          if (x === -STEP) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.stroke()
      })
      ctx.shadowBlur = 0
    }

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      draw(now, false)
    }

    const sync = () => {
      cancelAnimationFrame(raf)
      if (!desktop.matches) return
      resize()
      if (reduced.matches) draw(startRef.current + 40_000, true)
      else if (!document.hidden) raf = requestAnimationFrame(loop)
    }

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      if (pointer.target === 0 && pointer.presence < 0.01) {
        pointer.x = event.clientX
        pointer.y = event.clientY
      }
      pointer.tx = event.clientX
      pointer.ty = event.clientY
      pointer.target = 1
    }
    const onLeave = () => (pointer.target = 0)

    sync()
    window.addEventListener('resize', sync)
    window.addEventListener('pointermove', onMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
    document.addEventListener('visibilitychange', sync)
    desktop.addEventListener('change', sync)
    reduced.addEventListener('change', sync)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', sync)
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      document.removeEventListener('visibilitychange', sync)
      desktop.removeEventListener('change', sync)
      reduced.removeEventListener('change', sync)
    }
  }, [isDark])

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 hidden h-full w-full md:block" />
}
