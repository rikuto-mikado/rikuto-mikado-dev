import { useEffect, useRef } from 'react'

/*
 * Outer canvas: a luminous field of layered harmonic wave lines in three depth tiers.
 *   back  — 0.75px, faint, slow drift
 *   mid   — 1px, crisp, organic phase shift
 *   front — 1.5px, bright, with a soft cool-white glow
 * The outside is deliberately cold and monochrome, so the phosphor-green shell stands apart:
 * dark mode draws slate → silver → white; light mode draws charcoal ink. No section tint here.
 * The pointer (lerped for inertia) bends nearby lines away with a gentle ripple. Reduced motion
 * draws one still composition.
 * Desktop only: on mobile the device screen is the shell, so the canvas is hidden and idle.
 */

type Tier = 'back' | 'mid' | 'front'

interface Wave {
  tier: Tier
  base: number // vertical centre, fraction of height
  amp: [number, number, number] // fractions of height
  freq: [number, number, number] // cycles across the width
  speed: [number, number, number] // radians per second
  phase: number
}

const WAVES: Wave[] = [
  // Back tier
  { tier: 'back', base: 0.22, amp: [0.05, 0.018, 0.008], freq: [0.45, 1.3, 3.1], speed: [0.05, -0.07, 0.11], phase: 0.3 },
  { tier: 'back', base: 0.4, amp: [0.07, 0.02, 0.01], freq: [0.35, 1.1, 2.6], speed: [-0.04, 0.06, -0.1], phase: 1.9 },
  { tier: 'back', base: 0.63, amp: [0.06, 0.022, 0.009], freq: [0.5, 1.5, 2.9], speed: [0.045, -0.05, 0.12], phase: 3.6 },
  { tier: 'back', base: 0.82, amp: [0.05, 0.015, 0.008], freq: [0.4, 1.2, 3.4], speed: [-0.035, 0.08, -0.09], phase: 5.1 },
  // Mid tier
  { tier: 'mid', base: 0.33, amp: [0.08, 0.025, 0.01], freq: [0.55, 1.4, 2.7], speed: [0.08, -0.11, 0.17], phase: 0.9 },
  { tier: 'mid', base: 0.55, amp: [0.09, 0.03, 0.012], freq: [0.42, 1.25, 3.0], speed: [-0.07, 0.1, -0.15], phase: 2.7 },
  { tier: 'mid', base: 0.72, amp: [0.07, 0.025, 0.01], freq: [0.6, 1.6, 2.5], speed: [0.065, -0.09, 0.14], phase: 4.4 },
  // Front hero tier
  { tier: 'front', base: 0.47, amp: [0.1, 0.03, 0.012], freq: [0.38, 1.05, 2.4], speed: [0.11, -0.14, 0.2], phase: 1.3 },
  { tier: 'front', base: 0.52, amp: [0.11, 0.028, 0.01], freq: [0.34, 0.95, 2.2], speed: [-0.1, 0.13, -0.18], phase: 3.2 },
  { tier: 'front', base: 0.58, amp: [0.09, 0.032, 0.014], freq: [0.4, 1.15, 2.6], speed: [0.09, -0.12, 0.22], phase: 5.6 },
]

const STYLE: Record<Tier, { width: number; dark: [number, number]; light: [number, number]; push: number }> = {
  back: { width: 0.75, dark: [0.12, 0.18], light: [0.1, 0.15], push: 0.45 },
  mid: { width: 1, dark: [0.28, 0.42], light: [0.22, 0.32], push: 0.75 },
  front: { width: 1.5, dark: [0.65, 0.85], light: [0.5, 0.68], push: 1 },
}


const TAU = Math.PI * 2
const STEP = 5 // px between samples
const RADIUS = 170 // cursor influence (px)
const PUSH = 42 // max displacement (px)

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
    // Dark: cold silver — slate at the back, silver mid, pure white in front. Light: charcoal ink.
    const ink: RGB = isDark ? hexToRgb('#cbd5e1') : [28, 30, 38]
    const backInk: RGB = isDark ? hexToRgb('#94a3b8') : ink
    const midInk: RGB = ink
    const frontInk: RGB = isDark ? hexToRgb('#ffffff') : hexToRgb('#141416')
    const glow: RGB = isDark ? hexToRgb('#e2e8f0') : ink
    const pointer = pointerRef.current
    const waves = WAVES.map((wave, index) => ({ wave, index }))
    // Begin mid-drift rather than at phase zero
    if (!startRef.current) startRef.current = performance.now() - 40_000

    let width = 0
    let height = 0
    let raf = 0

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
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

      waves.forEach(({ wave, index: wi }) => {
        const style = STYLE[wave.tier]
        const [lo, hi] = isDark ? style.dark : style.light
        // Alpha breathes slowly within the tier's range
        const isFront = wave.tier === 'front'
        const alpha = Math.min(1, lo + (hi - lo) * (0.5 + 0.5 * Math.sin(t * 0.25 + wave.phase * 2)))

        if (isFront) {
          const gradient = ctx.createLinearGradient(0, 0, width, 0)
          gradient.addColorStop(0, rgba(ink, alpha * 0.55))
          gradient.addColorStop(0.45, rgba(frontInk, alpha))
          gradient.addColorStop(1, rgba(wi % 2 ? ink : frontInk, alpha * 0.7))
          ctx.strokeStyle = gradient
          ctx.shadowColor = rgba(glow, isDark ? 0.7 : 0.3)
          ctx.shadowBlur = isDark ? 12 : 6
        } else {
          ctx.strokeStyle = rgba(wave.tier === 'back' ? backInk : midInk, alpha)
          ctx.shadowBlur = 0
        }
        ctx.lineWidth = style.width

        ctx.beginPath()
        for (let x = -STEP; x <= width + STEP; x += STEP) {
          const w = x / width
          let y = wave.base
          for (let h = 0; h < 3; h++) y += wave.amp[h] * Math.sin(TAU * w * wave.freq[h] + t * wave.speed[h] + wave.phase * (h + 1))
          y *= height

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
