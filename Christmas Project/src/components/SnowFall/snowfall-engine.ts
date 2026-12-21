// Ported from the snow-fall experiment (../snow-fall/snowfall.js). Behaviour is unchanged; only types were added.
/**
 * Realistic snowfall engine (canvas, no dependencies).
 *
 * What makes it look real instead of gimmicky:
 *  - Depth: each flake has z in [0,1]. Size, speed, opacity and blur all derive from z,
 *    so near flakes are big, fast and soft (out of focus) and far flakes are tiny and slow.
 *  - Parallax layers: far flakes render on a canvas BEHIND your content, near flakes in FRONT.
 *  - Smooth motion: flutter is a sum of two incommensurate sines per flake (never random
 *    per-frame jitter) and horizontal velocity eases toward its target (inertia).
 *  - Wind: slowly evolving gusts + mouse "stirring" that decays exponentially.
 *  - Time-based (dt) so it runs identically at 60 / 120 / 144 Hz, DPR-aware.
 */

const TAU = Math.PI * 2
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const rand = (a: number, b: number) => a + Math.random() * (b - a)

// ---------- Procedural flake sprites (several variants of each kind) ----------
const TINT = '246,250,255' // snow is slightly cool-white, never pure #fff glow

function canvasOf(size: number): [HTMLCanvasElement, CanvasRenderingContext2D, number] {
  const c = document.createElement('canvas')
  c.width = c.height = size
  return [c, c.getContext('2d')!, size / 2]
}

// A: far specks. Solid core, tiny soft edge, no halo.
function makeSpeck() {
  const [c, g, r] = canvasOf(32)
  const grad = g.createRadialGradient(r, r, 0, r, r, r * 0.8)
  grad.addColorStop(0, `rgba(${TINT},1)`)
  grad.addColorStop(0.75, `rgba(${TINT},0.9)`)
  grad.addColorStop(1, `rgba(${TINT},0)`)
  g.fillStyle = grad
  g.beginPath()
  g.ellipse(r, r, r * 0.8, r * rand(0.62, 0.8), 0, 0, TAU)
  g.fill()
  return c
}

// B: fluffy aggregate flakes. Overlapping soft clumps make an irregular silhouette.
function makeFluff() {
  const [c, g, r] = canvasOf(64)
  const n = Math.round(rand(6, 10))
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU)
    const d = rand(0, r * 0.42)
    const cr = rand(r * 0.2, r * 0.42)
    const x = r + Math.cos(a) * d
    const y = r + Math.sin(a) * d
    const grad = g.createRadialGradient(x, y, 0, x, y, cr)
    grad.addColorStop(0, `rgba(${TINT},1)`)
    grad.addColorStop(0.5, `rgba(${TINT},0.85)`)
    grad.addColorStop(1, `rgba(${TINT},0)`)
    g.fillStyle = grad
    g.fillRect(x - cr, y - cr, cr * 2, cr * 2)
  }
  return c
}

// C: dendrite crystal (six arms, side branches). Each variant is different.
function makeCrystal() {
  const [c, g, r] = canvasOf(128)
  g.translate(r, r)
  g.lineCap = 'round'
  g.strokeStyle = `rgba(${TINT},0.95)`
  g.shadowColor = `rgba(${TINT},0.55)`
  g.shadowBlur = 3
  const arm = r * rand(0.72, 0.82)
  const branches = Math.round(rand(2, 4))
  const spots = Array.from({ length: branches }, (_, i) => (i + 1 + rand(-0.15, 0.15)) / (branches + 1.4))
  const hexCore = rand(0.1, 0.2) * r
  g.fillStyle = `rgba(${TINT},0.3)`
  g.beginPath()
  for (let i = 0; i < 6; i++) g.lineTo(Math.cos((i * TAU) / 6) * hexCore * 1.6, Math.sin((i * TAU) / 6) * hexCore * 1.6)
  g.closePath()
  g.fill()
  for (let i = 0; i < 6; i++) {
    g.save()
    g.rotate((i * TAU) / 6)
    g.lineWidth = r * 0.055
    g.beginPath(); g.moveTo(0, 0); g.lineTo(arm, 0); g.stroke()
    g.lineWidth = r * 0.04
    for (const p of spots) {
      const bx = arm * p
      const bl = arm * (0.34 * (1 - p) + 0.12)
      for (const dir of [-1, 1]) {
        g.beginPath()
        g.moveTo(bx, 0)
        g.lineTo(bx + Math.cos(Math.PI / 3) * bl, dir * Math.sin(Math.PI / 3) * bl)
        g.stroke()
      }
    }
    g.restore()
  }
  return c
}

const variants = (fn: () => HTMLCanvasElement, n: number) => Array.from({ length: n }, fn)

export type SnowFallOptions = {
  density: number
  speed: number
  wind: number
  size: number
  interactive: boolean
  pointerStrength: number
  backZ: number
  frontZ: number
  container: HTMLElement
  respectReducedMotion: boolean
}

type Flake = {
  kind: number
  sprite: HTMLCanvasElement
  z: number
  x: number
  y: number
  r: number
  fall: number
  vx: number
  p1: number
  p2: number
  f1: number
  f2: number
  amp: number
  angle: number
  spin: number
  flipPhase: number
  flipSpeed: number
  alpha: number
}

export class SnowFall {
  opts: SnowFallOptions
  sprites: HTMLCanvasElement[][]
  flakes: Flake[]
  time: number
  mouseWind: number
  px: number | null
  py: number | null
  pt: number
  pvx: number
  pvy: number
  running: boolean
  back: HTMLCanvasElement
  front: HTMLCanvasElement
  bctx: CanvasRenderingContext2D
  fctx: CanvasRenderingContext2D
  dpr = 1
  w = 0
  h = 0
  last = 0
  private _onResize: () => void
  private _onMove: (e: PointerEvent) => void
  private _tick: (now: number) => void

  constructor(options: Partial<SnowFallOptions> = {}) {
    this.opts = {
      density: 1,        // multiplier on flake count
      speed: 1,          // fall speed multiplier
      wind: 0.3,         // base wind, -1 (left) .. 1 (right)
      size: 1,           // size multiplier
      interactive: true, // mouse stirs the wind
      pointerStrength: 0.3, // how hard the mouse pushes snow (0 = none, 1 = strong)
      backZ: 0,          // z-index of canvas behind content
      frontZ: 3,         // z-index of canvas in front of content
      container: document.body,
      respectReducedMotion: true,
      ...options,
    }
    this.sprites = [variants(makeSpeck, 4), variants(makeFluff, 6), variants(makeCrystal, 6)]
    this.flakes = []
    this.time = Math.random() * 1000
    this.mouseWind = 0
    this.px = null; this.py = null; this.pt = 0; this.pvx = 0; this.pvy = 0
    this.running = false

    this.back = this._canvas(this.opts.backZ)
    this.front = this._canvas(this.opts.frontZ)
    this.bctx = this.back.getContext('2d')!
    this.fctx = this.front.getContext('2d')!

    this._onResize = () => this.resize()
    this._onMove = (e) => this._mouse(e)
    this._tick = (now) => this._frame(now)
    window.addEventListener('resize', this._onResize)
    if (this.opts.interactive) window.addEventListener('pointermove', this._onMove, { passive: true })

    this.resize()
    const reduce = this.opts.respectReducedMotion && matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!reduce) this.start()
  }

  _canvas(z: number) {
    const c = document.createElement('canvas')
    Object.assign(c.style, {
      position: 'fixed', inset: '0', width: '100%', height: '100%',
      pointerEvents: 'none', zIndex: String(z),
    })
    this.opts.container.appendChild(c)
    return c
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2)
    this.w = window.innerWidth
    this.h = window.innerHeight
    for (const c of [this.back, this.front]) {
      c.width = Math.round(this.w * this.dpr)
      c.height = Math.round(this.h * this.dpr)
    }
    this._populate()
  }

  _populate() {
    const target = Math.round((this.w * this.h) / 2000 * this.opts.density)
    const count = Math.max(120, Math.min(target, 1600))
    // Add or remove flakes without resetting those already in flight.
    while (this.flakes.length < count) this.flakes.push(this._spawn(true))
    this.flakes.length = count
    this.flakes.sort((a, b) => a.z - b.z) // far -> near
  }

  _spawn(anywhere: boolean): Flake {
    // Pick a flake kind. Far specks dominate; big flakes are rare, like real snowfall.
    const roll = Math.random()
    const kind = roll < 0.38 ? 0 : roll < 0.9 ? 1 : 2
    const zr = [[0.05, 0.4], [0.35, 1], [0.3, 0.9]][kind]
    const z = rand(zr[0], zr[1])
    const t = (z - zr[0]) / (zr[1] - zr[0])
    const scale = (Math.min(this.h / 900, 1.4) + 0.3) * this.opts.size
    const radius = [lerp(2.4, 4, t), lerp(3.4, 8.5, Math.pow(t, 1.5)), lerp(6, 13, t)][kind] * scale * 0.8
    const variantList = this.sprites[kind]
    return {
      kind,
      sprite: variantList[(Math.random() * variantList.length) | 0],
      z,
      x: rand(-50, this.w + 50),
      y: anywhere ? rand(-20, this.h + 20) : rand(-radius * 2 - 20, -radius),
      r: radius,
      fall: lerp(26, 120, Math.pow(z, 0.9)) * rand(0.85, 1.15) * scale, // px/s
      vx: 0,
      // Two slow sines with unrelated frequencies = organic, non-repeating flutter.
      p1: rand(0, TAU), p2: rand(0, TAU),
      f1: rand(0.25, 0.6), f2: rand(0.6, 1.3),
      amp: lerp(6, 22, z) * rand(0.6, 1.2),
      // Orientation: slow spin plus a 3D "flip" that foreshortens the flake as it tumbles.
      angle: rand(0, TAU),
      spin: rand(-0.6, 0.6),
      flipPhase: rand(0, TAU),
      flipSpeed: rand(0.5, 1.4),
      alpha: [rand(0.7, 1), rand(0.75, 1), rand(0.9, 1)][kind],
    }
  }

  _mouse(e: PointerEvent) {
    const now = performance.now()
    if (this.px !== null) {
      const dt = Math.max(now - this.pt, 8) / 1000
      const vx = (e.clientX - this.px) / dt
      const vy = (e.clientY - (this.py ?? e.clientY)) / dt
      // Smoothed pointer velocity (px/s) drives both the local push and the global gust.
      this.pvx += (vx - this.pvx) * 0.4
      this.pvy += (vy - this.pvy) * 0.4
      this.mouseWind = Math.max(-2, Math.min(2, this.mouseWind + vx * 3e-4 * this.opts.pointerStrength))
    }
    this.px = e.clientX
    this.py = e.clientY
    this.pt = now
  }

  // Slowly evolving global wind in [-1, 1]-ish, with gusts.
  _wind(t: number) {
    const gust = Math.sin(t * 0.13) * 0.5 + Math.sin(t * 0.37 + 1.7) * 0.3 + Math.sin(t * 0.9 + 4) * 0.12
    return this.opts.wind + gust * 0.35 + this.mouseWind
  }

  start() {
    if (this.running) return
    this.running = true
    this.last = performance.now()
    requestAnimationFrame(this._tick)
  }

  stop() {
    this.running = false
  }

  destroy() {
    this.stop()
    window.removeEventListener('resize', this._onResize)
    window.removeEventListener('pointermove', this._onMove)
    this.back.remove()
    this.front.remove()
  }

  _frame(now: number) {
    if (!this.running) return
    const dt = Math.min((now - this.last) / 1000, 1 / 20) // clamp after tab switches
    this.last = now
    this.time += dt
    this.mouseWind *= Math.exp(-dt * 1.2)
    const decay = Math.exp(-dt * 4)
    this.pvx *= decay
    this.pvy *= decay // stirring fades smoothly

    const wind = this._wind(this.time)
    const { w, h, dpr } = this
    this.bctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    this.fctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    this.bctx.clearRect(0, 0, w, h)
    this.fctx.clearRect(0, 0, w, h)

    const k = this.opts.pointerStrength
    const ease = 1 - Math.exp(-dt * 1.8) // inertia: velocity chases target, never snaps
    for (const f of this.flakes) {
      const flutter =
        Math.sin(this.time * f.f1 + f.p1) * 0.65 + Math.sin(this.time * f.f2 + f.p2) * 0.35
      const targetVx = wind * lerp(40, 150, f.z) + flutter * f.amp
      let push = 0
      if (this.px !== null && this.py !== null && this.opts.interactive) {
        const dx = f.x - this.px
        const dy = f.y - this.py
        const R = 200
        const d2 = dx * dx + dy * dy
        if (d2 < R * R) {
          const d = Math.sqrt(d2) || 1
          const fo = (1 - d / R) ** 2
          push = this.pvx * fo * 0.6 * k
          f.y += this.pvy * fo * 0.25 * k * dt
          const sp = Math.min(Math.hypot(this.pvx, this.pvy) / 600, 1.5)
          f.x += (dx / d) * fo * sp * 90 * k * dt // gently shoulder flakes aside
          f.y += (dy / d) * fo * sp * 90 * k * dt
        }
      }
      f.vx += (targetVx + push - f.vx) * ease
      f.x += f.vx * dt
      const vy = f.fall * this.opts.speed
      f.y += vy * dt
      f.angle += f.spin * dt

      if (f.y - f.r * 2 > h) Object.assign(f, this._spawn(false), { x: rand(-50, w + 50) })
      if (f.x < -60) f.x = w + 60
      else if (f.x > w + 60) f.x = -60

      const ctx = f.z < 0.55 ? this.bctx : this.fctx
      const d = f.r * 2
      let rot = f.angle
      let sx = 1
      let sy = 1
      if (f.kind === 1) {
        // Motion streak along the direction of travel (stronger when it's fast / windy).
        rot = Math.atan2(vy, f.vx)
        const stretch = 520
        sx = 1 + Math.min(Math.hypot(f.vx, vy) / stretch, 0.4)
        sy = 1 / Math.sqrt(sx)
      } else if (f.kind === 2) {
        sy = 0.6 + 0.4 * Math.abs(Math.cos(this.time * f.flipSpeed + f.flipPhase))
      }
      const cos = Math.cos(rot)
      const sin = Math.sin(rot)
      ctx.setTransform(cos * sx * dpr, sin * sx * dpr, -sin * sy * dpr, cos * sy * dpr, f.x * dpr, f.y * dpr)
      ctx.globalAlpha = f.alpha
      ctx.drawImage(f.sprite, -d / 2, -d / 2, d, d)
    }
    requestAnimationFrame(this._tick)
  }
}
