// The drawing kit of The Schematic, ported from design/prototypes/schematic.html: a hand-written pinhole camera and the
// calls the scenes draw with. No DOM and no three.js here. Calls collect 2D primitives in CSS pixels; flush() hands
// them to a Sink. Buffers are reused every frame on purpose: allocating per frame would drop frames.

export type Vec3 = [number, number, number]
export interface Path { pts: Vec3[]; len: number[]; total: number }

/** `soft` is a blur radius in pixels: depth of field. */
export interface Sink {
  segment(x1: number, y1: number, x2: number, y2: number, widthIndex: number, dashed: boolean, accent: boolean, alpha: number, soft?: number): void
  dot(x: number, y: number, size: number, alpha: number, soft?: number): void
  glint(x: number, y: number, radius: number, alpha: number, soft?: number): void
}

// ---------- maths ----------
export const TAU = Math.PI * 2
export const RAD = Math.PI / 180
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k
export const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a))
export const sm = (k: number) => k * k * (3 - 2 * k)
export const eOut = (k: number) => 1 - (1 - k) ** 3
export const eInOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2)
export const keyed = (q: number, ks: readonly (readonly [number, number])[]) => {
  for (let i = 1; i < ks.length; i++) if (q <= ks[i][0]) return lerp(ks[i - 1][1], ks[i][1], sm(seg(q, ks[i - 1][0], ks[i][0])))
  return ks[ks.length - 1][1]
}
/** 0 before `a`, 1 after `b`, linear between. */
export const span = (q: number, a: number, b: number) => (q <= a ? 0 : q >= b ? 1 : (q - a) / (b - a))

/** False under reduced motion: scenes then skip their idle beats. */
export let live = false
export function setLive(value: boolean) { live = value }

// ---------- camera: orbit a target, project by hand ----------
const NEAR = 0.35
let W = 1
let H = 1
const cam = { px: 0, py: 0, pz: 0, fx: 0, fy: 0, fz: -1, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, sx: 1000, sy: 1000, cx: 0, cy: 0, focus: 10, far: 30, lx: 0, lz: 0, lr2: 49, lmin: 0 }
/** The pointer's pool of light on the floor. Read-only outside this module. */
export const torch = { on: false, x: 0, z: 0 }

export function setViewport(w: number, h: number) { W = w; H = h }

/**
 * Orbits the target (tx, ty, tz), which lands on screen at (cx, cy). Tilted down, the camera makes upright lines lean
 * towards a point under the screen. `upright` shifts the lens instead, as an architect's camera does: the picture plane
 * stays vertical, so every vertical line in the world is vertical on screen, while the target keeps its place, its size
 * and its foreshortening.
 */
export function setCam(tx: number, ty: number, tz: number, az: number, el: number, dist: number, cx: number, cy: number, upright = false) {
  const ce = Math.cos(el), se = Math.sin(el), ca = Math.cos(az), sa = Math.sin(az), f = (H / 2) / Math.tan(16 * RAD)
  cam.px = tx + dist * sa * ce; cam.py = ty + dist * se; cam.pz = tz + dist * ca * ce
  cam.rx = ca; cam.ry = 0; cam.rz = -sa
  cam.cx = cx
  if (upright) {
    cam.fx = -sa; cam.fy = 0; cam.fz = -ca
    cam.ux = 0; cam.uy = 1; cam.uz = 0
    cam.sx = f * ce; cam.sy = f * ce * ce; cam.cy = cy - f * se * ce
  } else {
    cam.fx = -sa * ce; cam.fy = -se; cam.fz = -ca * ce
    cam.ux = -sa * se; cam.uy = ce; cam.uz = -ca * se
    cam.sx = f; cam.sy = f; cam.cy = cy
  }
  const depth = upright ? ce : 1 // how far away the target counts as, measured the way this camera measures
  cam.focus = dist * depth; cam.far = (dist * 2.4 + 6) * depth
}

/** One light per scene: brightness falls off from (lx, lz). */
export function setLight(lx: number, lz: number, lr2: number, lmin: number) { cam.lx = lx; cam.lz = lz; cam.lr2 = lr2; cam.lmin = lmin }

export const far = () => cam.far
export const focus = () => cam.focus
/** Where the camera is. */
export const eye = (): Vec3 => [cam.px, cam.py, cam.pz]

const pt = { x: 0, y: 0, z: 0 }
/** Screen position of a world point, or null if it is behind the camera. The returned object is reused. */
export function project(x: number, y: number, z: number): typeof pt | null {
  const dx = x - cam.px, dy = y - cam.py, dz = z - cam.pz, vz = dx * cam.fx + dy * cam.fy + dz * cam.fz
  if (vz < NEAR) return null
  pt.x = cam.cx + ((dx * cam.rx + dy * cam.ry + dz * cam.rz) * cam.sx) / vz
  pt.y = cam.cy - ((dx * cam.ux + dy * cam.uy + dz * cam.uz) * cam.sy) / vz
  pt.z = vz
  return pt
}

export function light(x: number, z: number) {
  let l = cam.lmin + (1 - cam.lmin) * Math.exp(-((x - cam.lx) ** 2 + (z - cam.lz) ** 2) / cam.lr2)
  if (torch.on) l = Math.min(1, l + 0.8 * Math.exp(-((x - torch.x) ** 2 + (z - torch.z) ** 2) / 2.4))
  return l
}

/** Puts the torch where the ray through screen point (mx, my) meets the floor; null switches it off. */
export function setTorch(mx: number | null, my = 0) {
  if (mx === null) { torch.on = false; return }
  const kx = (mx - cam.cx) / cam.sx, ky = (cam.cy - my) / cam.sy
  const dy = cam.fy + cam.ry * kx + cam.uy * ky
  if (dy > -1e-3) { torch.on = false; return }
  const s = -cam.py / dy
  torch.x = cam.px + (cam.fx + cam.rx * kx + cam.ux * ky) * s
  torch.z = cam.pz + (cam.fz + cam.rz * kx + cam.uz * ky) * s
  torch.on = true
}

// ---------- depth of field: what is far from the focus distance goes soft ----------
const SOFT = [0, 0.7, 1.5, 2.5] // blur radius in pixels, by level
const softAt = (z: number) => clamp(Math.ceil((Math.abs(1 - cam.focus / z) - 0.14) / 0.12), 0, 3)
/** Extra blur over the whole drawing while the page scrolls fast, from the speed in pixels per second. */
export const hazeAt = (speed: number) => 2.5 * clamp((Math.abs(speed) - 150) / 1500)

// ---------- primitives, sorted into width, dash, colour, alpha and softness buckets ----------
const buckets = new Map<number, number[]>()
const dots: number[][] = Array.from({ length: 8 }, () => [])
const glints: number[] = []

function push(key: number, x1: number, y1: number, x2: number, y2: number) {
  let b = buckets.get(key)
  if (!b) buckets.set(key, (b = []))
  b.push(x1, y1, x2, y2)
}

/** One straight line in the world. `col` 0 is the line colour, 1 the accent. */
export function L(ax: number, ay: number, az: number, bx: number, by: number, bz: number, alpha: number, col = 0, dash = 0, bold = 0) {
  let dx = ax - cam.px, dy = ay - cam.py, dz = az - cam.pz
  let z1 = dx * cam.fx + dy * cam.fy + dz * cam.fz, x1 = dx * cam.rx + dy * cam.ry + dz * cam.rz, y1 = dx * cam.ux + dy * cam.uy + dz * cam.uz
  dx = bx - cam.px; dy = by - cam.py; dz = bz - cam.pz
  let z2 = dx * cam.fx + dy * cam.fy + dz * cam.fz, x2 = dx * cam.rx + dy * cam.ry + dz * cam.rz, y2 = dx * cam.ux + dy * cam.uy + dz * cam.uz
  if (z1 < NEAR && z2 < NEAR) return
  if (z1 < NEAR) { const k = (NEAR - z1) / (z2 - z1); x1 += (x2 - x1) * k; y1 += (y2 - y1) * k; z1 = NEAR }
  else if (z2 < NEAR) { const k = (NEAR - z2) / (z1 - z2); x2 += (x1 - x2) * k; y2 += (y1 - y2) * k; z2 = NEAR }
  const X1 = cam.cx + (x1 * cam.sx) / z1, Y1 = cam.cy - (y1 * cam.sy) / z1, X2 = cam.cx + (x2 * cam.sx) / z2, Y2 = cam.cy - (y2 * cam.sy) / z2
  if ((X1 < -40 && X2 < -40) || (X1 > W + 40 && X2 > W + 40) || (Y1 < -40 && Y2 < -40) || (Y1 > H + 40 && Y2 > H + 40)) return
  const zm = (z1 + z2) / 2
  const wi = clamp(Math.round(1 + Math.log2(cam.focus / zm) * 2.2) + bold, 0, 3) // nearer wires draw thicker
  const ai = Math.round(clamp(alpha * light((ax + bx) / 2, (az + bz) / 2) * clamp(1.25 - zm / cam.far)) * 15)
  if (ai) push(col | (dash << 1) | (wi << 2) | (ai << 4) | (softAt(zm) << 8), X1, Y1, X2, Y2)
}

/** A long line, cut up so the light can fall off along it. */
export function Ls(ax: number, ay: number, az: number, bx: number, by: number, bz: number, alpha: number, col = 0, dash = 0, bold = 0) {
  const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay, bz - az) / 1.1))
  for (let i = 0; i < n; i++) L(lerp(ax, bx, i / n), lerp(ay, by, i / n), lerp(az, bz, i / n), lerp(ax, bx, (i + 1) / n), lerp(ay, by, (i + 1) / n), lerp(az, bz, (i + 1) / n), alpha, col, dash, bold)
}

/** A line given in screen pixels. */
export function line2(x1: number, y1: number, x2: number, y2: number, alpha: number, col = 0, widthIndex = 1) {
  const ai = Math.round(clamp(alpha) * 15)
  if (ai) push(col | (widthIndex << 2) | (ai << 4), x1, y1, x2, y2)
}

/** An accent dot given in screen pixels. */
export function glint2(x: number, y: number, radius: number) { glints.push(x, y, radius, 0) }

/** An accent dot in the world. */
export function glint(x: number, y: number, z: number, size = 2.6) {
  if (project(x, y, z)) glints.push(pt.x, pt.y, clamp((size * cam.focus) / pt.z, 1.5, 6), SOFT[softAt(pt.z)])
}

/** A faint floor point. */
export function dot(x: number, y: number, z: number, a: number) {
  if (!project(x, y, z) || pt.x < -4 || pt.x > W + 4 || pt.y < -4 || pt.y > H + 4) return
  const ai = Math.round(clamp(a * light(x, z) * clamp(1.25 - pt.z / cam.far)) * 7)
  if (ai) dots[ai].push(pt.x, pt.y, clamp((1.15 * cam.focus) / pt.z, 0.8, 2.2), SOFT[softAt(pt.z)])
}

type Span = [t0: number, t1: number, x0: number, y0: number, x1: number, y1: number]

// The prototype's canvas stroked each bucket as one path, so wires that share a stretch were painted once. The graphics
// card paints each segment, which would stack their opacity. Join segments on the same line that touch or overlap.
function union(b: number[]) {
  if (b.length <= 4) return b
  const byLine = new Map<string, Span[]>()
  for (let i = 0; i < b.length; i += 4) {
    let x0 = b[i], y0 = b[i + 1], x1 = b[i + 2], y1 = b[i + 3]
    if (x1 < x0 || (x1 === x0 && y1 < y0)) [x0, y0, x1, y1] = [x1, y1, x0, y0]
    const length = Math.hypot(x1 - x0, y1 - y0)
    const ux = length ? (x1 - x0) / length : 1, uy = length ? (y1 - y0) / length : 0
    const key = `${Math.round(Math.atan2(uy, ux) * 200)},${Math.round((ux * y0 - uy * x0) * 2)}`
    const span: Span = [ux * x0 + uy * y0, ux * x1 + uy * y1, x0, y0, x1, y1]
    const group = byLine.get(key)
    if (group) group.push(span)
    else byLine.set(key, [span])
  }
  const out: number[] = []
  for (const spans of byLine.values()) {
    spans.sort((p, q) => p[0] - q[0])
    let [, end, x0, y0, x1, y1] = spans[0]
    for (let i = 1; i < spans.length; i++) {
      const next = spans[i]
      if (next[0] <= end + 0.5) {
        if (next[1] > end) { end = next[1]; x1 = next[4]; y1 = next[5] }
      } else {
        out.push(x0, y0, x1, y1)
        ;[, end, x0, y0, x1, y1] = next
      }
    }
    out.push(x0, y0, x1, y1)
  }
  return out
}

/** Hands everything collected so far to the sink, with alpha scaled by `mul`, and empties the buckets. */
export function flush(mul: number, sink: Sink) {
  for (let ai = 1; ai < 8; ai++) {
    const b = dots[ai]
    for (let i = 0; i < b.length; i += 4) sink.dot(b[i], b[i + 1], b[i + 2], (ai / 7) * mul, b[i + 3])
    b.length = 0
  }
  for (const [key, b] of buckets) {
    const widthIndex = (key >> 2) & 3, dashed = ((key >> 1) & 1) === 1, accent = (key & 1) === 1, alpha = (((key >> 4) & 15) / 15) * mul, soft = SOFT[key >> 8]
    const lines = dashed ? b : union(b) // dashes restart on every segment, so those stay as they are
    for (let i = 0; i < lines.length; i += 4) sink.segment(lines[i], lines[i + 1], lines[i + 2], lines[i + 3], widthIndex, dashed, accent, alpha, soft)
    b.length = 0
  }
  for (let i = 0; i < glints.length; i += 4) sink.glint(glints[i], glints[i + 1], glints[i + 2], mul, glints[i + 3])
  glints.length = 0
}

/** Throws away anything collected: used when a scene fails halfway through a frame. */
export function discard() {
  buckets.forEach(b => { b.length = 0 })
  dots.forEach(b => { b.length = 0 })
  glints.length = 0
  torch.on = false
}

// ---------- shapes ----------
const UC: number[] = []
const US: number[] = []
for (let i = 0; i <= 96; i++) { UC.push(Math.cos((i / 96) * TAU)); US.push(Math.sin((i / 96) * TAU)) }

export function ring(cx: number, y: number, cz: number, r: number, a: number, col = 0, step = 1, frac = 1, bold = 0) {
  const n = Math.round(96 * clamp(frac))
  for (let i = 0; i < n; i += step) {
    const j = Math.min(96, i + step)
    L(cx + UC[i] * r, y, cz + US[i] * r, cx + UC[j] * r, y, cz + US[j] * r, a, col, 0, bold)
  }
}

export function mkPath(pts: Vec3[]): Path {
  const len = [0]
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]))
  return { pts, len, total: len[len.length - 1] }
}

/** The height every node floats at. */
export const Y0 = 0.75

/** A path at node height. A third value in a point lifts it. */
export const P3 = (...pts: ([number, number] | [number, number, number])[]) => mkPath(pts.map(([x, z, y = Y0]) => [x, y, z]))

const pp: Vec3 = [0, 0, 0]
/** The point at fraction `s` along a path. The returned array is reused. */
export function along(path: Path, s: number): Vec3 {
  const d = clamp(s) * path.total
  let i = 1
  while (i < path.len.length - 1 && path.len[i] < d) i++
  const a = path.pts[i - 1], b = path.pts[i], k = (d - path.len[i - 1]) / (path.len[i] - path.len[i - 1] || 1)
  pp[0] = lerp(a[0], b[0], k); pp[1] = lerp(a[1], b[1], k); pp[2] = lerp(a[2], b[2], k)
  return pp
}

export function edge(path: Path, a: number, col = 0, dash = 0, bold = 0) {
  for (let i = 1; i < path.pts.length; i++) {
    const A = path.pts[i - 1], B = path.pts[i]
    ;(dash ? L : Ls)(A[0], A[1], A[2], B[0], B[1], B[2], a, col, dash, bold)
  }
}

/** A point of light with a short tail that follows the bends. Draws nothing at 0 or 1. */
export function pulse(path: Path, s: number, tail = 0.12) {
  if (s <= 0 || s >= 1) return
  let px = 0, py = 0, pz = 0
  for (let i = 0; i <= 5; i++) {
    const c = along(path, Math.max(0, s - tail + (tail * i) / 5))
    if (i) L(px, py, pz, c[0], c[1], c[2], 0.2 + (0.8 * i) / 5, 1, 0, 1)
    px = c[0]; py = c[1]; pz = c[2]
  }
  if (project(px, py, pz)) glints.push(pt.x, pt.y, clamp((2.6 * cam.focus) / pt.z, 1.6, 4.6), SOFT[softAt(pt.z)])
}

/** An agent or service: a square on a stem, with pins and its outline on the floor. */
export function chip(x: number, z: number, a: number, on = 0, heat = 0) {
  const h = 0.42
  L(x - h, Y0, z - h, x + h, Y0, z - h, a); L(x + h, Y0, z - h, x + h, Y0, z + h, a); L(x + h, Y0, z + h, x - h, Y0, z + h, a); L(x - h, Y0, z + h, x - h, Y0, z - h, a)
  for (let k = -1; k <= 1; k++) { L(x + k * 0.24, Y0, z + h, x + k * 0.24, Y0, z + h + 0.13, a * 0.8); L(x + k * 0.24, Y0, z - h, x + k * 0.24, Y0, z - h - 0.13, a * 0.8) }
  L(x, 0, z, x, Y0, z, a * 0.55)
  L(x - h, 0, z - h, x + h, 0, z - h, 0.17); L(x + h, 0, z - h, x + h, 0, z + h, 0.17); L(x + h, 0, z + h, x - h, 0, z + h, 0.17); L(x - h, 0, z + h, x - h, 0, z - h, 0.17)
  if (on > 0) {
    const i = 0.06 + 0.17 * on + 0.05 * heat
    L(x - i, Y0, z - i, x + i, Y0, z - i, 1, 1, 0, 1); L(x + i, Y0, z - i, x + i, Y0, z + i, 1, 1, 0, 1); L(x + i, Y0, z + i, x - i, Y0, z + i, 1, 1, 0, 1); L(x - i, Y0, z + i, x - i, Y0, z - i, 1, 1, 0, 1)
  }
}

/** An input, an output or a person: a ring on a stem. */
export function term(x: number, z: number, a: number, on = 0) {
  ring(x, Y0, z, 0.4, a, 0, 4)
  L(x, 0, z, x, Y0, z, a * 0.55)
  ring(x, 0, z, 0.4, 0.22, 0, 6)
  if (on > 0) ring(x, Y0, z, 0.06 + 0.16 * on, 1, 1, 6, 1, 1)
}

/** A wire box between two opposite corners. */
export function box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, a: number, col = 0, dash = 0, bold = 0) {
  for (const y of [y0, y1]) { L(x0, y, z0, x1, y, z0, a, col, dash, bold); L(x1, y, z0, x1, y, z1, a, col, dash, bold); L(x1, y, z1, x0, y, z1, a, col, dash, bold); L(x0, y, z1, x0, y, z0, a, col, dash, bold) }
  for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) L(x, y0, z, x, y1, z, a, col, dash, bold)
}
