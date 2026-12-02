// The entrance, once per visit: a figure at ease on a tall chair in a long hall, drawn in the page's own lines, that
// draws itself, welcomes the visitor and breaks like glass to show the page. An original drawing: a nod to a famous
// throne-room welcome, with nobody else's character or art in it.

import { L, RAD, TAU, discard, flush, glint, lerp, setCam, setLight, span, type Vec3 } from '../../../lib/schematic/kit'
import type { Renderer, Rgb } from '../../../lib/schematic/renderer'

export const ENTRANCE = { words: 3.1, leave: 5.9, end: 6.7 }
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

const hash = (n: number) => {
  const v = Math.sin(n * 91.7) * 43758.5
  return v - Math.floor(v)
}

// an open 16-inch MacBook Pro resting on an upturned palm, held out past the chair, its screen to the viewer.
// The figure's head is ~0.65 tall, so 1 unit is ~36 cm: the 35.6 x 24.8 cm machine is 1.0 x 0.69.
const MAC = { x: -2.12, y: 2.8, z: 0.5, w: 1.0, d: 0.69, lean: 14 * RAD, r: 0.04 }
const ELBOW: Vec3 = [-1.75, 2.62, -0.05]
const PALM: Vec3 = [MAC.x + 0.05, MAC.y - 0.07, MAC.z + 0.05]
const CODE = [[0, 0.62], [0.06, 0.4], [0.12, 0.5], [0.12, 0.28], [0.06, 0.55], [0, 0.35], [0.06, 0.46]]
/** A point on the deck: u across, w from the hinge toward the front, h up from its top face. */
const onDeck = (u: number, w: number, h = 0): Vec3 => [MAC.x + u, MAC.y + h, MAC.z - MAC.d / 2 + w]
/** A point on the screen: u across, v up from the hinge, out toward the viewer. */
const onLid = (u: number, v: number, out = 0): Vec3 => [MAC.x + u, MAC.y + v * Math.cos(MAC.lean), MAC.z - MAC.d / 2 - v * Math.sin(MAC.lean) + out]
/** A rounded rectangle w wide from b0 to b1, in whatever plane `at` maps (a, b) into. */
const rounded = (at: (a: number, b: number) => Vec3, w: number, b0: number, b1: number, r = MAC.r) => {
  const x = w / 2 - r
  const corners = [[-x, b0 + r, Math.PI], [x, b0 + r, 1.5 * Math.PI], [x, b1 - r, 0], [-x, b1 - r, 0.5 * Math.PI]]
  const pts = corners.flatMap(([ca, cb, a0]) => [0, 1, 2, 3].map(i => at(ca + Math.cos(a0 + (i / 3) * (Math.PI / 2)) * r, cb + Math.sin(a0 + (i / 3) * (Math.PI / 2)) * r)))
  return [...pts, pts[0]]
}
function laptop(f: number): Stroke[] {
  const half = MAC.w / 2
  return [
    // the deck, its underside and front corners, the keyboard and the trackpad
    ...path(rounded((u, w) => onDeck(u, w), MAC.w, 0, MAC.d), f, 1),
    ...path(rounded((u, w) => onDeck(u, w, -0.05), MAC.w, 0, MAC.d), f + 0.15, 0.5),
    ...[-half, half].map(u => line(onDeck(u, MAC.d - 0.04), onDeck(u, MAC.d - 0.04, -0.05), f + 0.2, 0.6)),
    ...path(rounded((u, w) => onDeck(u, w, 0.002), 0.82, 0.05, 0.33, 0.02), f + 0.3, 0.35),
    ...path(rounded((u, w) => onDeck(u, w, 0.002), 0.4, 0.4, 0.64, 0.02), f + 0.35, 0.35),
    // the lid, the screen in its bezel, and the notch
    ...path(rounded((u, v) => onLid(u, v), MAC.w, 0, MAC.d), f + 0.25, 1),
    ...path(rounded((u, v) => onLid(u, v, 0.005), MAC.w - 0.06, 0.05, MAC.d - 0.03, 0.025), f + 0.4, 0.55),
    ...path([onLid(-0.05, MAC.d - 0.03, 0.01), onLid(-0.05, MAC.d - 0.06, 0.01), onLid(0.05, MAC.d - 0.06, 0.01), onLid(0.05, MAC.d - 0.03, 0.01)], f + 0.5, 0.55),
    // code on the screen
    ...CODE.map(([indent, len], i) => line(onLid(-0.4 + indent, 0.58 - i * 0.07, 0.01), onLid(-0.4 + indent + len, 0.58 - i * 0.07, 0.01), f + 0.6 + i * 0.05, 0.75, 1)),
    // the palm under it and the thumb over the front edge
    ...hoop(PALM[0], PALM[1], PALM[2], 0.11, 0.045, f + 0.3, 0.95, 0, 14),
    ...path([onDeck(0.14, MAC.d + 0.03, -0.06), onDeck(0.14, MAC.d + 0.01, 0.01), onDeck(0.11, MAC.d - 0.09, 0.012)], f + 0.45, 0.9),
  ]
}
/** The cursor blinking on the line after the code. */
function caret(t: number, alpha: number) {
  if (Math.floor(t * 2.2) % 2) return
  const v = 0.58 - CODE.length * 0.07, a = onLid(-0.4, v - 0.025, 0.01), b = onLid(-0.4, v + 0.025, 0.01)
  L(a[0], a[1], a[2], b[0], b[1], b[2], alpha, 1, 0, 1)
}

/** One curl of hair: a loose spiral facing the camera. */
const curl = (x: number, y: number, z: number, r: number, turn: number, from: number, alpha: number) =>
  path(Array.from({ length: 11 }, (_, i): Vec3 => {
    const a = turn + (i / 10) * 1.25 * TAU, k = r * (1 - i / 20)
    return [x + Math.cos(a) * k, y + Math.sin(a) * k * 0.9, z]
  }), from, alpha)
/** A short sleeve's hem across a limb, k of the way from a to b. */
const hem = (a: Vec3, b: Vec3, k: number, w: number, from: number) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len
  const p: Vec3 = [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]
  return [line([p[0] + nx * w, p[1] + ny * w, p[2]], [p[0] - nx * w, p[1] - ny * w, p[2]], from, 0.9)]
}
// big loose curls: wider than the face, piled up on top, a few falling onto the forehead
function hair(f: number): Stroke[] {
  const ring = Array.from({ length: 13 }, (_, i) => {
    const a = (-25 + (i / 12) * 230) * RAD
    return curl(0.2 + Math.cos(a) * 0.44, 3.88 + Math.sin(a) * 0.38, -0.44, 0.11 + hash(i + 40) * 0.04, hash(i + 41) * TAU, f + 0.2 + i * 0.03, 0.95)
  })
  const top = Array.from({ length: 6 }, (_, i) => {
    const a = (20 + (i / 5) * 140) * RAD
    return curl(0.2 + Math.cos(a) * 0.24, 3.94 + Math.sin(a) * 0.22, -0.42, 0.09 + hash(i + 50) * 0.03, hash(i + 51) * TAU, f + 0.45 + i * 0.03, 0.6)
  })
  // loose strands over the forehead: open hooks, not full curls
  const fringe = [0.06, 0.22, 0.36].map((x, i) =>
    path([[x - 0.05, 3.9, -0.3], [x, 3.84 - hash(i + 60) * 0.03, -0.3], [x + 0.05, 3.83, -0.3], [x + 0.06, 3.87, -0.3]], f + 0.55 + i * 0.04, 0.7))
  return [...ring, ...top, ...fringe].flat()
}
// a longer face with thick straight brows and stubble along the jaw
function face(f: number): Stroke[] {
  const at = (deg: number, k = 1): Vec3 => [0.2 + Math.cos(deg * RAD) * 0.25 * k, 3.62 + Math.sin(deg * RAD) * 0.34 * k, -0.38]
  return [
    ...path(Array.from({ length: 17 }, (_, i) => at(160 + i * 13.75)), f, 1),
    ...[[0.03, 0.17], [0.24, 0.38]].flatMap(([x0, x1]) => [0, 0.016].map(dy => line([x0, 3.725 - dy, -0.2], [x1, 3.725 - dy, -0.2], f + 0.7, dy ? 0.6 : 0.95))),
    ...[[0.06, 0.16], [0.26, 0.36]].map(([x0, x1]) => line([x0, 3.665, -0.2], [x1, 3.665, -0.2], f + 0.75, 0.45)),
    ...path([[0.21, 3.66, -0.18], [0.19, 3.53, -0.16], [0.24, 3.51, -0.16]], f + 0.8, 0.6),
    ...path([[0.12, 3.465, -0.17], [0.21, 3.477, -0.17], [0.3, 3.465, -0.17]], f + 0.85, 0.4),
    line([0.14, 3.43, -0.17], [0.3, 3.44, -0.17], f + 0.9, 0.85),
    ...Array.from({ length: 22 }, (_, i) => {
      const deg = 200 + i * 6.7, a = at(deg, 0.97), b = at(deg + 2, 0.86)
      return line(a, b, f + 1.0 + i * 0.01, 0.3)
    }),
  ]
}

// at ease: head resting on one hand, the other arm held out past the chair with an open laptop on its palm, one leg crossed
function figure(f = 1.45): Stroke[] {
  return [
    ...face(f),
    ...hair(f),
    // neck, slim shoulders, and a short-sleeved shirt: open collar, placket and buttons, faint stripes
    line([0.1, 3.31, -0.4], [0.08, 3.21, -0.42], f + 0.2, 0.9),
    line([0.31, 3.31, -0.4], [0.34, 3.21, -0.42], f + 0.2, 0.9),
    ...path([[0.08, 3.21, -0.42], [-0.14, 3.2, -0.45], [-0.58, 3.0, -0.5], [-0.36, 1.95, -0.35], [0.36, 1.95, -0.35], [0.64, 3.0, -0.5], [0.45, 3.2, -0.45], [0.34, 3.21, -0.42]], f + 0.25, 1),
    ...path([[0.08, 3.21, -0.4], [-0.1, 3.12, -0.38], [-0.02, 2.98, -0.36], [0.21, 2.95, -0.34]], f + 0.45, 0.85),
    ...path([[0.34, 3.21, -0.4], [0.52, 3.12, -0.38], [0.44, 2.98, -0.36], [0.21, 2.95, -0.34]], f + 0.45, 0.85),
    line([0.21, 2.95, -0.3], [0.19, 1.98, -0.3], f + 0.5, 0.7),
    line([0.25, 2.95, -0.3], [0.23, 1.98, -0.3], f + 0.55, 0.35),
    ...[2.75, 2.5, 2.25].flatMap((y, i) => hoop(0.215, y, -0.28, 0.018, 0.018, f + 0.6 + i * 0.05, 0.8, 0, 8)),
    ...[-0.3, -0.18, -0.06, 0.36, 0.48].map(x => line([x, 2.92, -0.32], [x * 0.85, 2.0, -0.32], f + 0.65, 0.15)),
    // one arm up to the cheek, knuckles against it
    ...limb([0.62, 2.95, -0.45], [1.38, 2.55, 0.1], 0.14, 0.11, f + 0.5),
    ...hem([0.62, 2.95, -0.45], [1.38, 2.55, 0.1], 0.5, 0.15, f + 0.6),
    ...limb([1.38, 2.55, 0.1], [0.55, 3.38, -0.15], 0.11, 0.07, f + 0.7),
    line([0.79, 3.27, -0.13], [0.68, 3.09, -0.13], f + 0.95, 0.8),
    ...path([[0.55, 3.38, -0.15], [0.44, 3.5, -0.12], [0.41, 3.64, -0.12]], f + 0.9, 1),
    ...path([[0.57, 3.46, -0.12], [0.49, 3.57, -0.1], [0.47, 3.66, -0.1]], f + 0.95, 0.8),
    line([0.61, 3.43, -0.12], [0.53, 3.35, -0.1], f + 1.0, 0.8),
    // the other clear of the chair, out over the armrest, the open laptop on its palm
    ...limb([-0.6, 2.95, -0.45], ELBOW, 0.14, 0.11, f + 0.55),
    ...hem([-0.6, 2.95, -0.45], ELBOW, 0.5, 0.15, f + 0.65),
    ...limb(ELBOW, PALM, 0.11, 0.08, f + 0.75),
    ...laptop(f + 0.9),
    // wide-leg trousers with a crease, and sneakers
    ...limb([-0.25, 1.95, -0.25], [-0.5, 2.0, 0.7], 0.2, 0.16, f + 0.7),
    ...limb([-0.5, 2.0, 0.7], [-0.48, 0.88, 0.85], 0.16, 0.15, f + 0.9),
    line([-0.5, 1.85, 0.8], [-0.48, 1.0, 0.88], f + 1.1, 0.5),
    ...path([[-0.62, 0.88, 0.9], [-0.66, 0.8, 1.1], [-0.6, 0.76, 1.2], [-0.36, 0.76, 1.15], [-0.34, 0.86, 0.95]], f + 1.05, 0.9),
    line([-0.65, 0.79, 1.12], [-0.35, 0.79, 1.12], f + 1.15, 0.9, 1),
    ...limb([0.28, 1.95, -0.25], [0.22, 2.5, 0.65], 0.2, 0.16, f + 0.75),
    ...limb([0.22, 2.5, 0.65], [-0.85, 2.0, 1.0], 0.16, 0.15, f + 0.95),
    line([0.05, 2.38, 0.8], [-0.66, 2.05, 1.0], f + 1.15, 0.5),
    ...path([[-0.82, 2.13, 1.0], [-1.12, 1.98, 1.08], [-1.2, 1.86, 1.1], [-1.1, 1.82, 1.1], [-0.88, 1.87, 1.05]], f + 1.1, 0.9),
    line([-1.18, 1.87, 1.1], [-0.9, 1.9, 1.06], f + 1.2, 0.9, 1),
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
  if (out === 0) caret(t, span(t, 2.9, 3.2))
  if (t > ENTRANCE.words - 0.3 && out < 0.5) { // the eyes open as the words arrive, and light catches the laptop's front corner
    glint(0.11, 3.65, -0.1, 1.8)
    glint(0.31, 3.65, -0.1, 1.8)
    const corner = onDeck(MAC.w / 2 - 0.03, MAC.d)
    glint(corner[0], corner[1], corner[2], 1.4)
  }
}

/** Runs the entrance if the boot script asked for one. Any click, key or scroll ends it at once. */
export function createEntrance() {
  const root = document.documentElement
  if (!root.classList.contains('entrance')) return null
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
