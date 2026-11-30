// A lab for trying pointer effects on the finished page. It wraps the site's renderer: the engine draws into it as usual,
// and it bends, pulls, erases, reveals or freezes what arrives before passing it on. A prototype, not part of the site.
import { createRenderer, type Renderer, type Rgb } from '../../../lib/schematic/renderer'

export type Mode = 'bend' | 'infinity' | 'blue' | 'red' | 'purple' | 'eyes' | 'void'
type Point = [number, number]

export const ZENO = { inner: 62, zone: 230 }
export const EYES = 140
const MAX_SEEN = 6000
const PULL = 260
const PUSH = 240
const TRAIL_LIFE = 1.5

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))

function distanceToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy
  const k = l2 ? clamp01(((px - ax) * dx + (py - ay) * dy) / l2) : 0
  return Math.hypot(px - ax - dx * k, py - ay - dy * k)
}

export function createLab() {
  const real = createRenderer()
  const pointer = { x: 0, y: 0, k: 0 }
  const state = { mode: 'infinity' as Mode, held: false, voidness: 0, inLens: 0, lengthInLens: 0 }
  const deep = { r: 0.17, g: 0.04, b: 0.37 }
  let last = performance.now()
  let dt = 0.016
  let time = 0
  let frame = 0

  // lines seen this frame, for the travelling lights of "true infinity"
  const seen = new Float32Array(MAX_SEEN * 4)
  let seenCount = 0
  const trail: { x: number; y: number; age: number }[] = []
  const shocks: { x: number; y: number; age: number }[] = []
  const motes = Array.from({ length: 170 }, () => ({ i: -1, t: 0, dir: 1 }))
  const rays = Array.from({ length: 380 }, () => ({ a: Math.random() * Math.PI * 2, r: Math.random(), speed: 0.15 + Math.random() * 0.6 }))

  // ---------- warps ----------
  function pull(x: number, y: number): Point {
    const dx = x - pointer.x, dy = y - pointer.y, d = Math.hypot(dx, dy)
    if (d >= PULL) return [x, y]
    const w = (1 - d / PULL) ** 2 * pointer.k
    const r = d * (1 - 0.82 * w), angle = Math.atan2(dy, dx) + 1.5 * w
    return [pointer.x + r * Math.cos(angle), pointer.y + r * Math.sin(angle)]
  }

  function push(x: number, y: number): Point {
    let px = x, py = y
    const dx = x - pointer.x, dy = y - pointer.y, d = Math.hypot(dx, dy) || 1
    if (d < PUSH) {
      const r = d + 95 * (1 - d / PUSH) ** 2 * pointer.k
      px = pointer.x + (dx / d) * r
      py = pointer.y + (dy / d) * r
    }
    for (const s of shocks) {
      const sx = px - s.x, sy = py - s.y, sd = Math.hypot(sx, sy) || 1
      const off = 44 * Math.exp(-2.2 * s.age) * Math.exp(-(((sd - 950 * s.age) / 44) ** 2))
      px += (sx / sd) * off
      py += (sy / sd) * off
    }
    return [px, py]
  }

  const inLens = (x: number, y: number) => Math.hypot(x - pointer.x, y - pointer.y) < EYES * pointer.k

  // how far inside an erased hole a point is: negative means gone
  function clearance(x: number, y: number) {
    let least = pointer.k > 0.05 ? Math.hypot(x - pointer.x, y - pointer.y) - 56 * pointer.k : 1e9
    for (const p of trail) least = Math.min(least, Math.hypot(x - p.x, y - p.y) - 50 * Math.sqrt(1 - p.age / TRAIL_LIFE))
    return least
  }

  function nearHoles(x1: number, y1: number, x2: number, y2: number) {
    if (pointer.k > 0.05 && distanceToSegment(pointer.x, pointer.y, x1, y1, x2, y2) < 66) return true
    return trail.some(p => distanceToSegment(p.x, p.y, x1, y1, x2, y2) < 60)
  }

  function pieces(x1: number, y1: number, x2: number, y2: number, size: number, each: (ax: number, ay: number, bx: number, by: number) => void) {
    const n = Math.min(120, Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / size)))
    for (let i = 0; i < n; i++) each(x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n, x1 + ((x2 - x1) * (i + 1)) / n, y1 + ((y2 - y1) * (i + 1)) / n)
  }

  // ---------- what the engine draws, treated ----------
  function segment(x1: number, y1: number, x2: number, y2: number, wi: number, dashed: boolean, accent: boolean, alpha: number) {
    if (alpha > 0.35 && !dashed && seenCount < MAX_SEEN && Math.hypot(x2 - x1, y2 - y1) > 18) seen.set([x1, y1, x2, y2], seenCount++ * 4)
    const emit = (ax: number, ay: number, bx: number, by: number, hot = accent, a = alpha) => real.segment(ax, ay, bx, by, wi, dashed, hot, a)
    const warped = (warp: (x: number, y: number) => Point) =>
      pieces(x1, y1, x2, y2, 11, (ax, ay, bx, by) => {
        const from = warp(ax, ay), to = warp(bx, by)
        emit(from[0], from[1], to[0], to[1])
      })
    const k = pointer.k

    switch (state.mode) {
      case 'blue':
        if (k > 0.01 && distanceToSegment(pointer.x, pointer.y, x1, y1, x2, y2) < PULL) warped(pull)
        else emit(x1, y1, x2, y2)
        return
      case 'red':
        if (shocks.length || (k > 0.01 && distanceToSegment(pointer.x, pointer.y, x1, y1, x2, y2) < PUSH)) warped(push)
        else emit(x1, y1, x2, y2)
        return
      case 'purple':
        if (!nearHoles(x1, y1, x2, y2)) { emit(x1, y1, x2, y2); return }
        pieces(x1, y1, x2, y2, 7, (ax, ay, bx, by) => {
          const c = clearance((ax + bx) / 2, (ay + by) / 2)
          if (c < 0) return
          if (c < 9) emit(ax, ay, bx, by, true, Math.max(alpha, 0.95)) // the torn edge burns
          else emit(ax, ay, bx, by)
        })
        return
      case 'eyes': {
        const dimmed = alpha * (1 - 0.55 * k)
        if (k < 0.01 || distanceToSegment(pointer.x, pointer.y, x1, y1, x2, y2) >= EYES * k) { emit(x1, y1, x2, y2, accent, dimmed); return }
        let touched = false
        pieces(x1, y1, x2, y2, 8, (ax, ay, bx, by) => {
          if (!inLens((ax + bx) / 2, (ay + by) / 2)) { emit(ax, ay, bx, by, accent, dimmed); return }
          touched = true
          state.lengthInLens += Math.hypot(bx - ax, by - ay)
          emit(ax, ay, bx, by, accent, Math.min(1, alpha * 3 + 0.3))
        })
        if (touched) state.inLens++
        if (inLens(x1, y1)) real.dot(x1, y1, 3.2, 0.9)
        if (inLens(x2, y2)) real.dot(x2, y2, 3.2, 0.9)
        return
      }
      case 'void':
        emit(x1, y1, x2, y2, accent, alpha * (1 - 0.5 * state.voidness))
        return
      default:
        emit(x1, y1, x2, y2)
    }
  }

  function point(x: number, y: number, size: number, alpha: number, draw: (x: number, y: number, size: number, alpha: number) => void) {
    const k = pointer.k
    switch (state.mode) {
      case 'blue': { const p = pull(x, y); draw(p[0], p[1], size, alpha); return }
      case 'red': { const p = push(x, y); draw(p[0], p[1], size, alpha); return }
      case 'purple': if (clearance(x, y) >= 0) draw(x, y, size, alpha); return
      case 'infinity': if (Math.hypot(x - pointer.x, y - pointer.y) >= ZENO.inner * k) draw(x, y, size, alpha); return
      case 'eyes': if (inLens(x, y)) draw(x, y, size * 1.8, Math.min(1, alpha * 3 + 0.2)); else draw(x, y, size, alpha * (1 - 0.55 * k)); return
      case 'void': draw(x, y, size, alpha * (1 - 0.5 * state.voidness)); return
      default: draw(x, y, size, alpha)
    }
  }

  // ---------- what the effect adds ----------
  function circle(cx: number, cy: number, r: number, accent: boolean, alpha: number, wi = 0, from = 0, turn = Math.PI * 2) {
    const n = Math.max(12, Math.round((r * turn) / 9))
    for (let i = 0; i < n; i++) {
      const a = from + (turn * i) / n, b = from + (turn * (i + 1)) / n
      real.segment(cx + Math.cos(a) * r, cy + Math.sin(a) * r, cx + Math.cos(b) * r, cy + Math.sin(b) * r, wi, false, accent, alpha)
    }
  }

  // True infinity: lights travel along the page's own lines and slow the closer they get, so they never arrive.
  function travel() {
    const { inner, zone } = ZENO, k = pointer.k
    if (k > 0.01) {
      for (let n = 0; n < 6; n++) circle(pointer.x, pointer.y, inner + (zone - inner) / 2 ** n, false, k * (0.14 + n * 0.07))
      circle(pointer.x, pointer.y, inner, true, 0.9 * k, 1)
    }
    if (!seenCount) return
    for (const m of motes) {
      if (m.i < 0 || m.i >= seenCount) { m.i = Math.floor(Math.random() * seenCount); m.t = Math.random(); m.dir = Math.random() < 0.5 ? -1 : 1 }
      const o = m.i * 4, ax = seen[o], ay = seen[o + 1], bx = seen[o + 2], by = seen[o + 3]
      const length = Math.hypot(bx - ax, by - ay) || 1
      const x = ax + (bx - ax) * m.t, y = ay + (by - ay) * m.t
      const d = Math.hypot(x - pointer.x, y - pointer.y)
      if (k > 0.2 && d < inner * k - 2) { m.i = -1; continue }
      const slow = clamp01((d - inner) / (zone - inner)) ** 1.7
      const speed = 130 * (1 - k + k * slow)
      const next = m.t + (m.dir * speed * dt) / length
      const nx = ax + (bx - ax) * next, ny = ay + (by - ay) * next
      // never let a light cross into the bubble: it waits at the edge, getting closer without arriving
      if (!(k > 0.2 && Math.hypot(nx - pointer.x, ny - pointer.y) < inner * k + 1)) m.t = next
      const tail = Math.min(speed * 0.14, length) * m.dir
      const px = ax + (bx - ax) * m.t, py = ay + (by - ay) * m.t
      if (tail) real.segment(px - ((bx - ax) / length) * tail, py - ((by - ay) / length) * tail, px, py, 2, false, true, 0.75)
      real.glint(px, py, 2.2, 1)
      if (m.t < 0 || m.t > 1) m.i = -1
    }
  }

  function core(radius: number) {
    if (pointer.k > 0.01) real.glint(pointer.x, pointer.y, radius * pointer.k, pointer.k)
  }

  function overlay() {
    const { x, y, k } = pointer
    if (state.mode === 'infinity') travel()
    if (state.mode === 'blue' && k > 0.01) {
      core(5)
      for (let j = 0; j < 3; j++) {
        const ph = 1 - ((time * 0.8 + j / 3) % 1)
        circle(x, y, 8 + 90 * ph, true, (1 - ph) * k, 1)
      }
    }
    if (state.mode === 'red') {
      core(7)
      if (k > 0.01) circle(x, y, 34 + Math.sin(time * 6) * 3, true, 0.8 * k, 1)
      for (const s of shocks) {
        circle(s.x, s.y, 950 * s.age + 6, true, Math.exp(-2.4 * s.age), 2)
        circle(s.x, s.y, 780 * s.age + 6, true, 0.5 * Math.exp(-2.4 * s.age), 0)
      }
    }
    if (state.mode === 'purple' && k > 0.01) {
      core(14)
      circle(x, y, 27, true, k, 2, time * 4, Math.PI * 1.4)
      circle(x, y, 40, true, 0.7 * k, 1, -time * 3, Math.PI)
      for (let j = 0; j < 7; j++) {
        const a = time * (2 + (j % 3)) + j * 0.9, r = 44 + 9 * Math.sin(time * 5 + j)
        real.glint(x + Math.cos(a) * r, y + Math.sin(a) * r, 1.8, k)
      }
    }
    if (state.mode === 'eyes' && k > 0.01) {
      const R = EYES * k
      for (let gx = Math.ceil((x - R) / 24) * 24; gx < x + R; gx += 24) {
        const h = Math.sqrt(Math.max(0, R * R - (gx - x) ** 2))
        real.segment(gx, y - h, gx, y + h, 0, false, false, 0.14 * k)
      }
      for (let gy = Math.ceil((y - R) / 24) * 24; gy < y + R; gy += 24) {
        const w = Math.sqrt(Math.max(0, R * R - (gy - y) ** 2))
        real.segment(x - w, gy, x + w, gy, 0, false, false, 0.14 * k)
      }
      circle(x, y, R, true, 0.95 * k, 1)
      circle(x, y, R + 7, true, 0.4 * k, 0, time * 0.6, Math.PI * 0.5)
      circle(x, y, R + 7, true, 0.4 * k, 0, time * 0.6 + Math.PI, Math.PI * 0.5)
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2
        real.segment(x + Math.cos(a) * 6, y + Math.sin(a) * 6, x + Math.cos(a) * 16, y + Math.sin(a) * 16, 1, false, true, k)
      }
    }
    if (state.mode === 'void' && state.voidness > 0.01) {
      const v = state.voidness, reach = Math.hypot(innerWidth, innerHeight)
      rays.forEach((ray, i) => {
        ray.r += ray.speed * dt * (0.15 + ray.r)
        if (ray.r > 1) ray.r = 0.02
        const from = 40 + ray.r * reach, to = from + 14 + 320 * ray.r * ray.r
        const c = Math.cos(ray.a), s = Math.sin(ray.a)
        real.segment(x + c * from, y + s * from, x + c * to, y + s * to, ray.r > 0.3 ? 3 : 1, false, i % 4 === 0, v * clamp01(0.25 + ray.r * 3))
      })
      for (let j = 0; j < 3; j++) circle(x, y, 26 + j * 12, j === 1, v * (0.9 - j * 0.2), 1, time * (j % 2 ? -0.7 : 0.9) + j, Math.PI * 1.6)
    }
  }

  const renderer: Renderer = {
    group: real.group,
    background: real.background,
    begin(line: Rgb, accent: Rgb) {
      const now = performance.now()
      dt = Math.min(0.05, (now - last) / 1000)
      last = now
      time += dt
      frame++
      seenCount = 0
      state.inLens = 0
      state.lengthInLens = 0
      state.voidness += ((state.held && state.mode === 'void' ? 1 : 0) - state.voidness) * (1 - Math.exp(-dt * 5))
      for (const list of [shocks, trail]) {
        for (const item of list) item.age += dt
        while (list.length && list[0].age >= (list === trail ? TRAIL_LIFE : 1.5)) list.shift()
      }
      const tip = trail.at(-1)
      if (state.mode === 'purple' && pointer.k > 0.4 && (!tip || Math.hypot(tip.x - pointer.x, tip.y - pointer.y) > 14)) trail.push({ x: pointer.x, y: pointer.y, age: 0 })
      real.setLens(pointer.x, pointer.y, state.mode === 'bend' ? pointer.k : 0)
      real.begin(line, accent)
    },
    segment,
    dot: (x, y, size, alpha) => point(x, y, size, alpha, real.dot),
    glint: (x, y, radius, alpha) => point(x, y, radius, alpha, real.glint),
    setLens(x, y, strength) {
      pointer.x = x
      pointer.y = y
      pointer.k = strength
    },
    end() {
      overlay()
      const v = state.voidness
      if (v > 0.01) {
        const bg = real.background
        bg.setRGB(bg.r + (deep.r * 0.55 - bg.r) * v, bg.g + (deep.g * 0.55 - bg.g) * v, bg.b + (deep.b * 0.55 - bg.b) * v)
      }
      real.end()
    },
    setHaze: real.setHaze,
    resize: real.resize,
    stats: real.stats,
    primitive: real.primitive,
    dispose: real.dispose,
  }

  return {
    renderer,
    state,
    pointer,
    frames: () => frame,
    setMode(mode: Mode) {
      state.mode = mode
      state.held = false
      trail.length = 0
      shocks.length = 0
    },
    shock(x: number, y: number) { shocks.push({ x, y, age: 0 }) },
    setDeep(r: number, g: number, b: number) { deep.r = r; deep.g = g; deep.b = b },
  }
}
