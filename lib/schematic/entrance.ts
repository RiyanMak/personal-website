// The entrance, once per visit: a figure at ease on a tall chair in a long hall, drawn in the page's own lines, that
// draws itself, welcomes the visitor and breaks like glass to show the page. An original drawing: a nod to a famous
// throne-room welcome, with nobody else's character or art in it.

import { L, RAD, TAU, discard, flush, glint, lerp, setCam, setLight, span, type Vec3 } from './kit'
import type { Renderer, Rgb } from './renderer'

export const ENTRANCE = { words: 3.1, leave: 5.9, end: 6.7 }
/** The sessionStorage key that stops it playing twice in a visit. The boot script in app/layout.tsx reads it. */
export const SEEN = 'sch-entrance'
const DRAW = 0.45 // seconds a stroke takes to draw

interface Stroke { a: Vec3; b: Vec3; from: number; alpha: number; accent: number }

const line = (a: Vec3, b: Vec3, from: number, alpha: number, accent = 0): Stroke => ({ a, b, from, alpha, accent })
const path = (points: Vec3[], from: number, alpha: number, accent = 0) =>
  points.slice(1).map((p, i) => line(points[i], p, from + i * Math.min(0.04, 0.6 / points.length), alpha, accent))
/** An oval facing the camera. */
const hoop = (x: number, y: number, z: number, rx: number, ry: number, from: number, alpha: number, accent = 0, n = 24) =>
  path(Array.from({ length: n + 1 }, (_, i): Vec3 => [x + Math.cos((i / n) * TAU) * rx, y + Math.sin((i / n) * TAU) * ry, z]), from, alpha, accent)
const diamond = (x: number, y: number, z: number, w: number, h: number, from: number, alpha: number) =>
  path([[x, y + h, z], [x + w, y, z], [x, y - h, z], [x - w, y, z], [x, y + h, z]], from, alpha, 1)
const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, from: number, alpha: number) => [
  ...[y0, y1].flatMap(y => path([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [x0, y, z0]], from, alpha)),
  ...[[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => line([x, y0, z], [x, y1, z], from + 0.15, alpha)),
]
/** A long line cut into short ones, so the light falls off along it and it can break apart. */
const cut = (a: Vec3, b: Vec3, from: number, alpha: number) => {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 1.2)
  const at = (i: number): Vec3 => [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n), lerp(a[2], b[2], i / n)]
  return Array.from({ length: n }, (_, i) => line(at(i), at(i + 1), from, alpha))
}
// a limb is two edges, so it reads as a body and not as a stick
const limb = (a: Vec3, b: Vec3, wa: number, wb: number, from: number) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len
  return [
    ...[-1, 1].map(s => line([a[0] + nx * wa * s, a[1] + ny * wa * s, a[2]], [b[0] + nx * wb * s, b[1] + ny * wb * s, b[2]], from, 1)),
    line([b[0] + nx * wb, b[1] + ny * wb, b[2]], [b[0] - nx * wb, b[1] - ny * wb, b[2]], from + 0.1, 0.8),
  ]
}

function chair(): Stroke[] {
  const Z = -0.85
  const sides = [-1, 1].flatMap(s => [
    // posts into three nested pointed arches
    ...path([[s * 1.25, 0.75, Z], [s * 1.25, 4.9, Z], [0, 6.2, Z]], 0.55, 0.95),
    ...path([[s * 1.0, 1.8, Z], [s * 1.0, 4.7, Z], [0, 5.75, Z]], 0.8, 0.8),
    ...path([[s * 0.8, 1.8, Z], [s * 0.8, 4.55, Z], [0, 5.35, Z]], 0.95, 0.4),
    // a pinnacle on each post, and little leaves up the arch
    ...path([[s * 1.34, 4.9, Z], [s * 1.25, 5.95, Z], [s * 1.16, 4.9, Z]], 1.1, 0.9),
    ...diamond(s * 1.25, 6.08, Z, 0.07, 0.13, 1.4, 0.95),
    ...[0.25, 0.5, 0.75].map(k => line([s * 1.25 * (1 - k), 4.9 + 1.3 * k, Z], [s * (1.25 * (1 - k) + 0.17), 5 + 1.3 * k, Z], 1.2 + k * 0.2, 0.85)),
    // armrest, its two legs and an inlay
    ...path([[s * 1.25, 2.45, Z], [s * 1.55, 2.45, Z], [s * 1.55, 2.45, 0.6], [s * 1.2, 2.45, 0.6], [s * 1.2, 2.45, Z]], 0.9, 0.9),
    ...[1.2, 1.55].map(x => line([s * x, 2.45, 0.6], [s * x, 0.75, 0.6], 1.1, 0.7)),
    ...diamond(s * 1.375, 1.75, 0.6, 0.09, 0.3, 1.3, 0.6),
  ])
  return [
    ...sides,
    // the finial
    line([0, 6.2, Z], [0, 6.9, Z], 1.3, 1, 1),
    ...diamond(0, 6.6, Z, 0.13, 0.22, 1.5, 0.95),
    ...hoop(0, 6.98, Z, 0.08, 0.08, 1.65, 0.9, 1, 12),
    // lattice at the top of the back
    ...[-0.5, 0, 0.5].flatMap(x => diamond(x, 4.55, Z, 0.25, 0.42, 1.5 + Math.abs(x) * 0.3, 0.4)),
    ...diamond(0, 5.06, Z, 0.12, 0.2, 1.8, 0.55),
    // seat and base
    line([-1.2, 1.95, 0.6], [1.2, 1.95, 0.6], 1.0, 0.8),
    line([-1.2, 1.75, 0.6], [1.2, 1.75, 0.6], 1.1, 0.5),
    line([-1.55, 0.95, 0.6], [1.55, 0.95, 0.6], 1.15, 0.6),
    ...[-0.8, 0.8].flatMap(x => diamond(x, 1.35, 0.6, 0.16, 0.24, 1.35, 0.45)),
  ]
}

// at ease: head resting on one hand, the other arm along the chair, one leg crossed over
function figure(f = 1.45): Stroke[] {
  return [
    // face: head, chin, brows, nose and the start of a smile
    ...hoop(0.2, 3.62, -0.4, 0.26, 0.32, f, 1),
    ...path([[0.0, 3.45, -0.36], [0.18, 3.27, -0.34], [0.39, 3.43, -0.36]], f + 0.15, 0.9),
    line([0.04, 3.72, -0.2], [0.17, 3.7, -0.2], f + 0.7, 0.85),
    line([0.25, 3.7, -0.2], [0.38, 3.73, -0.2], f + 0.7, 0.85),
    line([0.21, 3.65, -0.18], [0.18, 3.53, -0.16], f + 0.8, 0.6),
    ...path([[0.13, 3.45, -0.17], [0.23, 3.43, -0.17], [0.31, 3.47, -0.17]], f + 0.9, 0.9),
    // hair swept back, with one loose strand
    ...path([[-0.08, 3.6, -0.38], [-0.09, 3.84, -0.38], [0.09, 4.02, -0.38], [0.36, 3.98, -0.38], [0.54, 3.77, -0.38], [0.59, 3.44, -0.4]], f + 0.2, 1),
    ...path([[0.05, 3.89, -0.3], [0.23, 3.99, -0.3], [0.46, 3.86, -0.3], [0.52, 3.6, -0.34]], f + 0.35, 0.8),
    ...path([[0.04, 3.84, -0.3], [0.25, 3.9, -0.3], [0.41, 3.77, -0.3]], f + 0.45, 0.7),
    ...path([[0.1, 3.99, -0.3], [0.14, 3.81, -0.17], [0.19, 3.67, -0.14], [0.13, 3.55, -0.14]], f + 0.55, 0.9),
    // neck, shoulders, the long coat and its standing collar
    line([0.1, 3.31, -0.4], [0.08, 3.21, -0.42], f + 0.2, 0.9),
    line([0.31, 3.31, -0.4], [0.34, 3.21, -0.42], f + 0.2, 0.9),
    ...path([[0.08, 3.21, -0.42], [-0.14, 3.2, -0.45], [-0.62, 3.0, -0.5], [-0.4, 1.95, -0.35], [0.4, 1.95, -0.35], [0.68, 3.0, -0.5], [0.45, 3.2, -0.45], [0.34, 3.21, -0.42]], f + 0.25, 1),
    ...path([[-0.14, 3.2, -0.5], [-0.22, 3.52, -0.55], [0.0, 3.36, -0.52]], f + 0.45, 0.85),
    ...path([[0.45, 3.2, -0.5], [0.58, 3.5, -0.55], [0.41, 3.36, -0.52]], f + 0.45, 0.85),
    ...path([[-0.14, 3.2, -0.25], [0.12, 2.3, -0.2], [0.34, 3.2, -0.25]], f + 0.5, 0.8),
    ...path([[-0.28, 3.12, -0.28], [0.02, 2.32, -0.22], [-0.12, 1.97, -0.3]], f + 0.6, 0.6),
    ...path([[0.5, 3.1, -0.28], [0.22, 2.32, -0.22], [0.3, 1.97, -0.3]], f + 0.6, 0.6),
    // sash, its knot and the two ends
    ...[2.28, 2.12].map(y => line([-0.46, y, -0.2], [0.46, y, -0.2], f + 0.65, 0.9, 1)),
    ...diamond(0.1, 2.2, -0.15, 0.09, 0.11, f + 0.8, 0.95),
    ...path([[0.07, 2.1, -0.1], [-0.02, 1.7, 0.5], [-0.12, 1.36, 0.9]], f + 0.9, 0.8, 1),
    ...path([[0.14, 2.1, -0.1], [0.16, 1.66, 0.5], [0.1, 1.28, 0.9]], f + 0.95, 0.8, 1),
    // one arm up to the cheek, knuckles against it
    ...limb([0.62, 2.95, -0.45], [1.38, 2.55, 0.1], 0.14, 0.11, f + 0.5),
    ...limb([1.38, 2.55, 0.1], [0.55, 3.38, -0.15], 0.11, 0.07, f + 0.7),
    line([0.79, 3.27, -0.13], [0.68, 3.09, -0.13], f + 0.95, 0.8),
    ...path([[0.55, 3.38, -0.15], [0.44, 3.5, -0.12], [0.41, 3.64, -0.12]], f + 0.9, 1),
    ...path([[0.57, 3.46, -0.12], [0.49, 3.57, -0.1], [0.47, 3.66, -0.1]], f + 0.95, 0.8),
    line([0.61, 3.43, -0.12], [0.53, 3.35, -0.1], f + 1.0, 0.8),
    // the other along the armrest, fingers hanging
    ...limb([-0.6, 2.95, -0.45], [-1.36, 2.52, -0.2], 0.14, 0.11, f + 0.55),
    ...limb([-1.36, 2.52, -0.2], [-1.38, 2.5, 0.62], 0.11, 0.07, f + 0.75),
    ...[-0.07, -0.02, 0.03, 0.08].flatMap((dx, i) => path([[-1.38 + dx, 2.5, 0.62], [-1.38 + dx, 2.33, 0.72], [-1.35 + dx, 2.18 + Math.abs(i - 1.5) * 0.035, 0.72]], f + 0.9 + i * 0.03, 0.85)),
    // legs, pleats, sandals
    ...limb([-0.25, 1.95, -0.25], [-0.5, 2.0, 0.7], 0.2, 0.15, f + 0.7),
    ...limb([-0.5, 2.0, 0.7], [-0.48, 0.85, 0.85], 0.15, 0.09, f + 0.9),
    line([-0.5, 1.85, 0.8], [-0.48, 1.0, 0.88], f + 1.1, 0.5),
    ...path([[-0.48, 0.85, 0.85], [-0.72, 0.77, 1.05], [-0.35, 0.77, 1.05], [-0.48, 0.85, 0.85]], f + 1.05, 0.9),
    line([-0.61, 0.8, 1.0], [-0.4, 0.82, 0.96], f + 1.15, 0.9, 1),
    ...limb([0.28, 1.95, -0.25], [0.22, 2.5, 0.65], 0.2, 0.15, f + 0.75),
    ...limb([0.22, 2.5, 0.65], [-0.85, 2.0, 1.0], 0.15, 0.09, f + 0.95),
    line([0.05, 2.38, 0.8], [-0.66, 2.05, 1.0], f + 1.15, 0.5),
    ...path([[-0.85, 2.0, 1.0], [-1.16, 1.82, 1.08], [-0.9, 1.86, 1.08], [-0.85, 2.0, 1.0]], f + 1.1, 0.9),
    // coat tails
    ...[-1, 1].flatMap(s => [
      ...path([[s * 0.4, 1.95, -0.3], [s * 0.95, 1.5, 0.1], [s * 1.05, 0.78, 0.3]], f + 0.6, 0.7),
      line([s * 0.55, 1.84, -0.2], [s * 0.8, 0.8, 0.2], f + 0.8, 0.4),
    ]),
  ]
}

function hall(): Stroke[] {
  const floor = [
    ...[-9, -7.5, -6, -4.5, 4.5, 6, 7.5, 9].flatMap(x => cut([x, 0, -7], [x, 0, 4.5], 0.1, 0.22)),
    ...[-7, -5.5, -4, -2.5, 3.2, 4.4].flatMap(z => cut([-9, 0, z], [9, 0, z], 0.1 + (z + 7) * 0.02, 0.18)),
  ]
  // three steps, and a runner up them
  const steps = [0, 1, 2].flatMap(i => {
    const w = 3.4 - i * 0.65, d = 2.1 - i * 0.35, top = (i + 1) * 0.25
    return [...box(-w, i * 0.25, -d, w, top, d, 0.1 + i * 0.15, 0.7), line([-w + 0.15, top, d - 0.12], [w - 0.15, top, d - 0.12], 0.4 + i * 0.15, 0.3)]
  })
  const runner = [
    ...[-0.75, 0.75].flatMap(x => path([[x, 0.01, 5], [x, 0.01, 2.1], [x, 0.25, 2.1], [x, 0.25, 1.75], [x, 0.5, 1.75], [x, 0.5, 1.4], [x, 0.75, 1.4], [x, 0.76, 0.65]], 0.6, 0.55, 1)),
    ...[2.8, 3.7, 4.6].flatMap(z => path([[-0.55, 0.01, z], [0, 0.01, z - 0.3], [0.55, 0.01, z], [0, 0.01, z + 0.3], [-0.55, 0.01, z]], 0.9, 0.4)),
  ]
  // two rows of pillars going back, with a banner either side
  const pillars = [-1, 1].flatMap(s => [-5, -2, 1].flatMap((z, i) => {
    const x = s * 4.9, from = 0.3 + (2 - i) * 0.2
    return [
      ...box(x - 0.28, 0.3, z - 0.28, x + 0.28, 7.2, z + 0.28, from, 0.34),
      ...box(x - 0.42, 0, z - 0.42, x + 0.42, 0.3, z + 0.42, from, 0.38),
      ...box(x - 0.42, 7.2, z - 0.42, x + 0.42, 7.5, z + 0.42, from + 0.2, 0.38),
      line([x, 0.3, z + 0.29], [x, 7.2, z + 0.29], from + 0.3, 0.2),
    ]
  }))
  const banners = [-1, 1].flatMap(s => {
    const x0 = s * 3.45, x1 = s * 4.25, m = s * 3.85, z = -3.5
    return [
      ...path([[x0, 6.7, z], [x0, 3.5, z], [m, 3.0, z], [x1, 3.5, z], [x1, 6.7, z], [x0, 6.7, z]], 0.9, 0.5),
      ...diamond(m, 5.2, z, 0.26, 0.45, 1.7, 0.65),
      ...diamond(m, 5.2, z, 0.1, 0.18, 1.85, 0.8),
      line([m, 6.7, z], [m, 5.65, z], 1.6, 0.35),
      line([m, 4.75, z], [m, 3.35, z], 1.9, 0.35),
    ]
  })
  // a great ringed seal behind the chair
  const seal = [
    ...hoop(0, 3.9, -2.4, 2.55, 2.55, 1.7, 0.4, 0, 64),
    ...hoop(0, 3.9, -2.4, 2.95, 2.95, 1.85, 0.55, 1, 64),
    ...hoop(0, 3.9, -2.4, 3.07, 3.07, 1.9, 0.25, 0, 64),
    ...Array.from({ length: 48 }, (_, i) => {
      const a = (i / 48) * TAU, long = i % 4 === 0, r = long ? 2.92 : 2.74
      return line([Math.cos(a) * 2.62, 3.9 + Math.sin(a) * 2.62, -2.4], [Math.cos(a) * r, 3.9 + Math.sin(a) * r, -2.4], 2.0 + i * 0.008, long ? 0.6 : 0.35, long ? 1 : 0)
    }),
  ]
  return [...floor, ...steps, ...runner, ...pillars, ...banners, ...seal]
}

const STROKES = [...hall(), ...chair(), ...figure()]

const hash = (n: number) => {
  const v = Math.sin(n * 91.7) * 43758.5
  return v - Math.floor(v)
}

/** Collects the scene at `t` seconds into the kit's buffers. */
export function drawEntrance(t: number, W: number, H: number) {
  const phone = W < 720
  const k = span(t, 0, ENTRANCE.leave), out = span(t, ENTRANCE.leave, ENTRANCE.end), fade = 1 - out * out
  setCam(0, 3.0, 0, lerp(-9, 3, k) * RAD, lerp(1, 7, k) * RAD, lerp(phone ? 34 : 21, phone ? 29 : 17.5, k) - out * 6, W * 0.5, H * 0.47)
  setLight(0, 0, 60, 0.25)

  STROKES.forEach(({ a, b, from, alpha, accent }, i) => {
    const g = span(t, from, from + DRAW)
    if (g <= 0) return
    let ax = a[0], ay = a[1], bx = lerp(a[0], b[0], g), by = lerp(a[1], b[1], g)
    if (out > 0) { // breaking: every stroke flies out from the figure, turning as it falls
      const mx = (ax + bx) / 2, my = (ay + by) / 2
      const away = (out * out * (1.2 + hash(i) * 2.4)) / (Math.hypot(mx, my - 3.6) + 0.6)
      const nx = mx + mx * away, ny = my + (my - 3.6) * away - out * out * hash(i + 2) * 1.6
      const turn = (hash(i + 9) - 0.5) * out * 2.6, c = Math.cos(turn), s = Math.sin(turn), hx = (bx - ax) / 2, hy = (by - ay) / 2
      ax = nx - hx * c + hy * s; ay = ny - hx * s - hy * c
      bx = nx + hx * c - hy * s; by = ny + hx * s + hy * c
    }
    L(ax, ay, a[2], bx, by, lerp(a[2], b[2], g), alpha * fade, accent, 0, accent)
  })

  for (let i = 0; i < 56; i++) { // light from behind the chair
    const a = (i / 56) * TAU + t * 0.05, r0 = 3.35 + (i % 3) * 0.2, r1 = r0 + 0.9 + (i % 5) * 0.7
    L(Math.cos(a) * r0, 3.9 + Math.sin(a) * r0, -2.6, Math.cos(a) * r1, 3.9 + Math.sin(a) * r1, -2.6, 0.32 * span(t, 2.0, 3.3) * fade, i % 4 === 0 ? 1 : 0)
  }
  for (let i = 0; i < 110; i++) { // motes rising around it
    const x = (hash(i) - 0.5) * 9, z = (hash(i + 7) - 0.5) * 3
    const y = 0.3 + ((hash(i + 13) + t * (0.05 + hash(i + 3) * 0.09)) % 1) * 6.4
    L(x, y, z, x, y + 0.05 + hash(i + 5) * 0.1, z, 0.65 * span(t, 1.8, 3.0) * fade * (1 - y / 8), 1)
  }
  if (out > 0) for (let i = 0; i < 40; i++) { // shards
    const a = hash(i + 21) * TAU, r = 0.4 + hash(i + 22) * 2.4 + out * (2 + hash(i + 23) * 5)
    const x = Math.cos(a) * r, y = 3.6 + Math.sin(a) * r, z = hash(i + 24) * 2 - 0.5, size = 0.14 + hash(i + 25) * 0.45, turn = a + out * 5 * (hash(i + 26) - 0.5)
    const corner = (j: number): [number, number] => [x + Math.cos(turn + j * 2.3) * size, y + Math.sin(turn + j * 2.3) * size]
    for (let j = 0; j < 3; j++) {
      const [x1, y1] = corner(j), [x2, y2] = corner((j + 1) % 3)
      L(x1, y1, z, x2, y2, z, 0.95 * (1 - out), i % 3 === 0 ? 1 : 0)
    }
  }
  if (t > ENTRANCE.words - 0.3 && out < 0.5) { // the eyes open as the words arrive
    glint(0.11, 3.65, -0.1, 1.8)
    glint(0.31, 3.65, -0.1, 1.8)
  }
}

/** Runs the entrance if the boot script asked for one. Any click, key or scroll ends it at once. */
export function createEntrance() {
  const root = document.documentElement
  if (!root.classList.contains('entrance')) return null
  try { sessionStorage.setItem(SEEN, 'seen') } catch { /* storage refused: it may play again */ }
  const events = ['pointerdown', 'keydown', 'click'] as const
  const stopListening = () => events.forEach(type => window.removeEventListener(type, finish))
  function finish() {
    stopListening()
    if (!root.classList.contains('entrance')) return
    root.classList.remove('entrance')
    root.classList.add('entered')
    delete root.dataset.entrance
  }
  events.forEach(type => window.addEventListener(type, finish, { passive: true }))
  root.dataset.entrance = 'playing'
  let t = 0
  return {
    /** Draws one frame and returns true, or returns false once the page has the screen. */
    frame(dt: number, W: number, H: number, renderer: Renderer, lineColour: Rgb, accent: Rgb) {
      if (scrollY > 4) finish()
      if (!root.classList.contains('entrance')) return false
      t += dt
      root.dataset.entrance = t < ENTRANCE.words ? 'playing' : t < ENTRANCE.leave ? 'words' : 'leaving'
      try {
        discard()
        renderer.background.setRGB(0, 0, 0)
        renderer.setLens(0, 0, 0)
        renderer.begin(lineColour, accent)
        drawEntrance(t, W, H)
        flush(1, renderer)
        renderer.end()
      } catch (error) {
        console.warn('The entrance could not be drawn; showing the page.', error)
        discard()
        finish()
        return false
      }
      if (t >= ENTRANCE.end) finish()
      return true
    },
    destroy: stopListening,
  }
}
