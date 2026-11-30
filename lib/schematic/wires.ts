// Screen-space wires: the ones around the cards, and the joins from one system to the next.

import { clamp, eInOut, eOut, glint2, lerp, line2, seg } from './kit'
import type { StopState } from './stop-runtime'

export interface DeckGeometry {
  W: number
  H: number
  phone: boolean
  /** Card height. */
  ch: number
  K: number
  flipAt(i: number): number
  /** Card centres relative to the middle of the deck. */
  cards: { x: number; y: number }[]
}

/** Where the next system's first node is on screen, so the trunk can run into it. `a` is 0 while it is not shown. */
export interface Entry { x: number; y: number; a: number }

const walked: [number, number] = [0, 0]

// A point at fraction s along a 2D polyline given as x, y pairs.
function walk(points: number[], s: number) {
  let total = 0
  for (let i = 2; i < points.length; i += 2) total += Math.hypot(points[i] - points[i - 2], points[i + 1] - points[i - 1])
  let d = clamp(s) * total
  for (let i = 2; i < points.length; i += 2) {
    const l = Math.hypot(points[i] - points[i - 2], points[i + 1] - points[i - 1])
    if (d <= l || i === points.length - 2) {
      const k = l ? Math.min(1, d / l) : 0
      walked[0] = lerp(points[i - 2], points[i], k)
      walked[1] = lerp(points[i - 1], points[i + 1], k)
      return walked
    }
    d -= l
  }
  return walked
}

/** A point of light travelling a screen-space route. */
export function spark(points: number[], s: number, len = 0.07) {
  if (s <= 0 || s >= 1) return
  const [ax, ay] = walk(points, Math.max(0, s - len))
  const [bx, by] = walk(points, s)
  line2(ax, ay, bx, by, 1, 1, 2)
  glint2(bx, by, 3)
}

// A wire from (sx, sy) down and across into (bx, by). When its start has left the top of the screen, only the last
// stretch is drawn, fading upward, so it never crosses a title.
export function wireInto(sx: number, sy: number, bx: number, by: number, a: number, up: number) {
  const mid = (sy + by) / 2, stub = Math.max(mid, by - 150)
  if (up > 0) {
    line2(sx, sy, sx, mid, a * up)
    line2(sx, mid, bx, mid, a * up)
    if (stub > mid) line2(bx, mid, bx, stub, a * up)
  }
  for (let i = 0; i < 3; i++) line2(bx, lerp(stub, by, i / 3), bx, lerp(stub, by, (i + 1) / 3), a * lerp(up, 1, (i + 1) / 3))
  return [sx, sy, sx, mid, bx, mid, bx, by]
}

// The wire out of one stop runs down the page and into the next, so there is always a line between two systems.
export function joins(stops: StopState[], t: number, H: number) {
  stops.forEach((from, i) => {
    const to: StopState | undefined = stops[i + 1]
    if (from.vis && from.out.ok) {
      const grow = from.off < 0 ? 1 : eOut(seg(from.q, 0.95, 1)), sx = from.out.x, sy = from.out.y
      if (grow <= 0) return
      if (grow >= 1 && to?.vis && to.in.ok && to.in.y > sy + 40) {
        const up = clamp((sy + 160) / 120), route = wireInto(sx, sy, to.in.x, to.in.y, 0.75, up)
        if (up > 0.3) for (let k = 0; k < 2; k++) spark(route, (t * 0.35 + k * 0.5) % 1, 0.06)
      } else {
        const ey = lerp(sy, Math.max(sy, H + 30), grow)
        line2(sx, sy, sx, ey, 0.75)
        if (grow >= 1) for (let k = 0; k < 2; k++) spark([sx, sy, sx, ey], (t * 0.35 + k * 0.5) % 1, 0.06)
      }
    } else if (to?.vis && to.in.ok) wireInto(to.in.x, -1000, to.in.x, to.in.y, 0.75 * to.a * (1 - seg(to.q, 0.45, 0.6)), 0)
  })
}

const STRANDS = 3 // either side of the middle one
const STEPS = 56

// where the ribbon's spine is at fraction s: across the screen, curling back on itself as it goes
function spine(s: number, wind: number, W: number, H: number): [number, number] {
  return [
    W * (-0.1 + 1.2 * s + 0.07 * Math.sin(s * 9 + wind * 0.8)),
    H * (0.5 + 0.34 * Math.sin(s * 6 + wind * 0.55) * (0.65 + 0.35 * Math.sin(s * 3 - wind * 0.3))),
  ]
}

/** A ribbon of strands that swings round behind the cards: the scroll winds it along, and it sways by itself. */
export function ribbon(p: number, off: number, t: number, W: number, H: number) {
  const grown = seg(p, 0.1, 0.3) // it runs in from the left as the stack fans
  if (grown <= 0) return
  const wind = p * 9 + t * 0.35
  let last: [number, number][] = []
  for (let i = 0; i <= Math.round(STEPS * grown); i++) {
    const s = i / STEPS
    const [x, y] = spine(s, wind, W, H), [ax, ay] = spine(s + 0.002, wind, W, H)
    const length = Math.hypot(ax - x, ay - y) || 1, nx = -(ay - y) / length, ny = (ax - x) / length
    const half = 1.5 + 6.5 * Math.abs(Math.sin(s * 7 - wind * 0.7)) // it twists: now its face, now its edge
    const across: [number, number][] = []
    for (let k = -STRANDS; k <= STRANDS; k++) across.push([x + nx * k * half, y + off + ny * k * half])
    last.forEach(([x1, y1], j) => {
      const edge = j === 0 || j === last.length - 1, middle = j === STRANDS
      line2(x1, y1, across[j][0], across[j][1], middle ? 1 : edge ? 0.85 : 0.36, middle ? 1 : 0, edge || middle ? 3 : 2)
    })
    last = across
  }
}

/** One wire comes down to the deck, splits to the four cards, and leaves again as one. */
export function deckWires(p: number, off: number, t: number, deck: DeckGeometry, next: Entry) {
  const { W, H, phone, ch, K, flipAt, cards } = deck
  ribbon(p, off, t, W, H)
  const ax = W / 2, ay = H * 0.52 + off, top = off - 14, jy = ay - ch / 2 - (phone ? 38 : 76)
  const trunk = eOut(seg(p, 0.01, 0.11 * K))
  if (trunk <= 0) return
  line2(ax, top, ax, lerp(top, jy, trunk), 0.75)
  if (trunk < 1) { glint2(ax, lerp(top, jy, trunk), 2.6); return }

  const reach = lerp(jy, H + 60 + off, eInOut(seg(p, 0.11 * K, 0.24 * K)))
  let minX = ax, maxX = ax, low = -1e9
  cards.forEach((card, i) => {
    const tx = ax + card.x, ty = ay + card.y - ch / 2 - 5
    minX = Math.min(minX, tx); maxX = Math.max(maxX, tx); low = Math.max(low, ay + card.y + ch / 2 + 5)
    if (ty > jy) line2(tx, jy, tx, Math.min(ty, reach), 0.75)
    spark([ax, top, ax, jy, tx, jy, tx, ty], seg(p, flipAt(i) - 0.05 * K, flipAt(i) + 0.012 * K), 0.1)
  })
  if (maxX - minX > 1) line2(minX, jy, maxX, jy, 0.75)

  const x0 = flipAt(3) + 0.11 * K, left = 1 - x0
  const gather = eInOut(seg(p, x0, x0 + left * 0.3))
  const meet = eInOut(seg(p, x0 + left * 0.3, x0 + left * 0.55))
  const leave = eOut(seg(p, x0 + left * 0.55, x0 + left * 0.85))
  if (gather <= 0) return
  const by = low + (phone ? 26 : 54)
  for (const card of cards) {
    const tx = ax + card.x, y0 = ay + card.y + ch / 2 + 5
    line2(tx, y0, tx, lerp(y0, by, gather), 0.75)
    if (meet > 0) line2(tx, by, lerp(tx, ax, meet), by, 0.75)
  }
  if (leave <= 0) return

  // the trunk runs on to the next system's first node once that system is on screen
  const join = next.a > 0.02 && next.y > by + 24 ? next.a : 0, up = clamp((by + 40) / 120)
  if (join < 1 && up > 0) line2(ax, by, ax, lerp(by, H + 30, leave), 0.75 * (1 - join) * up)
  const route = join > 0 ? wireInto(ax, by, next.x, next.y, 0.75 * join, up) : null
  if (leave < 1 || up <= (join > 0.5 ? 0.3 : 0)) return
  cards.forEach((card, i) => {
    const tx = ax + card.x, y0 = ay + card.y + ch / 2 + 5
    const path = route && join > 0.5 ? [tx, y0, tx, by, ax, by, ...route.slice(2)] : [tx, y0, tx, by, ax, by, ax, H + 30]
    spark(path, (t * 0.3 + i * 0.25) % 1, 0.05)
  })
}
