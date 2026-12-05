import { useEffect, useRef } from 'react'

/*
 * Mobile home: a 48px strip dividing the identity block from the pillars — the desktop wave field
 * scaled down. Five independent lines sit on baselines near the centre (42% → 58%) but swing
 * boldly (primary amplitude 26–38% of the strip), each at a strongly contrasting frequency with
 * its own phase and opposing drift, so they sweep from near the top edge to near the bottom and
 * cross one another rather than running in parallel. Baseline ± amplitude is sized to stay inside
 * the strip, with a 3px clamp as a backstop so strokes never clip. Back / mid / front tiers vary
 * weight and opacity. Drawn in the shell's accent (phosphor in dark, ink in light), fading out at
 * both ends. 30 fps, paused off-screen or in a hidden tab; reduced motion draws one still frame.
 */

interface Line {
  base: number // baseline, fraction of height
  amp: [number, number] // primary sweep, secondary ripple (fractions of height)
  freq: [number, number] // cycles across the width
  speed: [number, number] // radians per second (sign = drift direction)
  phase: number
  alpha: number
  width: number
  glow: number
}

const LINES: Line[] = [
  // Front hero: the longest, boldest sweep (8% → 92% of the strip)
  { base: 0.5, amp: [0.38, 0.04], freq: [0.65, 2.7], speed: [0.48, -0.66], phase: 0.3, alpha: 0.9, width: 1.25, glow: 4 },
  // Mid tier
  { base: 0.44, amp: [0.34, 0.04], freq: [1.05, 3.3], speed: [-0.42, 0.58], phase: 2.1, alpha: 0.46, width: 1, glow: 0 },
  { base: 0.56, amp: [0.32, 0.05], freq: [1.45, 2.2], speed: [0.36, -0.5], phase: 4.4, alpha: 0.4, width: 1, glow: 0 },
  // Back tier: thin and faint, quicker ripples
  { base: 0.42, amp: [0.3, 0.05], freq: [1.85, 3.9], speed: [-0.31, 0.44], phase: 1.2, alpha: 0.24, width: 0.75, glow: 0 },
  { base: 0.58, amp: [0.26, 0.06], freq: [2.3, 4.4], speed: [0.27, -0.4], phase: 5.5, alpha: 0.2, width: 0.75, glow: 0 },
]

/** Keep every stroke a few pixels inside the strip */
const CLEAR = 3

const TAU = Math.PI * 2

export default function WaveStrip() {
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
    let lastColor = 0
    let visible = true
    let color = '#4ade80'

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      color = getComputedStyle(canvas).getPropertyValue('--c-accent').trim() || color
    }

    const draw = (now: number) => {
      const t = (now - start) / 1000
      ctx.clearRect(0, 0, width, height)
      ctx.lineCap = 'round'
      ctx.strokeStyle = color
      ctx.globalCompositeOperation = 'source-over'
      for (const line of LINES) {
        ctx.globalAlpha = line.alpha
        ctx.lineWidth = line.width
        ctx.shadowColor = color
        ctx.shadowBlur = line.glow
        ctx.beginPath()
        for (let x = 0; x <= width + 4; x += 4) {
          const w = x / width
          let y = line.base
          for (let h = 0; h < 2; h++) y += line.amp[h] * Math.sin(TAU * w * line.freq[h] + t * line.speed[h] + line.phase * (h + 1))
          y = Math.min(height - CLEAR, Math.max(CLEAR, y * height))
          if (x === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.stroke()
      }
      ctx.globalAlpha = 1
      ctx.shadowBlur = 0
      // Fade both ends so the strip reads as a contained divider (without pinching the lines together)
      const fade = ctx.createLinearGradient(0, 0, width, 0)
      fade.addColorStop(0, 'rgba(0, 0, 0, 0)')
      fade.addColorStop(0.16, 'rgba(0, 0, 0, 1)')
      fade.addColorStop(0.84, 'rgba(0, 0, 0, 1)')
      fade.addColorStop(1, 'rgba(0, 0, 0, 0)')
      ctx.globalCompositeOperation = 'destination-in'
      ctx.fillStyle = fade
      ctx.fillRect(0, 0, width, height)
      ctx.globalCompositeOperation = 'source-over'
    }

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      if (now - last < 32) return
      last = now
      // The accent glides between themes, so follow it while running
      if (now - lastColor > 250) {
        lastColor = now
        color = getComputedStyle(canvas).getPropertyValue('--c-accent').trim() || color
      }
      draw(now)
    }

    const sync = () => {
      cancelAnimationFrame(raf)
      resize()
      if (reduced.matches) draw(start + 20_000)
      else if (visible && !document.hidden) raf = requestAnimationFrame(loop)
      else draw(performance.now())
    }

    // The accent token flips with the theme class on <html>
    const themeWatch = new MutationObserver(sync)
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    io.observe(canvas)

    sync()
    window.addEventListener('resize', sync)
    document.addEventListener('visibilitychange', sync)
    reduced.addEventListener('change', sync)
    return () => {
      cancelAnimationFrame(raf)
      themeWatch.disconnect()
      io.disconnect()
      window.removeEventListener('resize', sync)
      document.removeEventListener('visibilitychange', sync)
      reduced.removeEventListener('change', sync)
    }
  }, [])

  return <canvas ref={canvasRef} aria-hidden="true" className="block h-12 w-full" />
}
