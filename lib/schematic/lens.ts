// The Infinity pointer: whatever is drawn bends away from the cursor and never reaches it. Screen pixels.
// A point r pixels from the cursor moves out to r + inner × (1 − r/reach)². At the cursor it lands `inner` away,
// at `reach` and beyond it does not move, and nothing in between ever gets closer than `inner`.

export const LENS = { inner: 70, reach: 220 }
const PIECE = 14 // the longest stretch of a bent line drawn straight
const DEPTH = 8

/** Writes where (x, y) ends up into `out`, with the lens at (mx, my) and strength 0 to 1. */
export function bend(x: number, y: number, mx: number, my: number, strength: number, out: [number, number]) {
  const dx = x - mx, dy = y - my, r = Math.hypot(dx, dy)
  if (r >= LENS.reach || strength <= 0) {
    out[0] = x
    out[1] = y
    return out
  }
  const k = 1 - r / LENS.reach
  const pushed = r + LENS.inner * k * k * strength
  out[0] = mx + (r ? dx / r : 1) * pushed
  out[1] = my + (r ? dy / r : 0) * pushed
  return out
}

function distance(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax, dy = by - ay, length2 = dx * dx + dy * dy
  const k = length2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / length2)) : 0
  return Math.hypot(px - ax - dx * k, py - ay - dy * k)
}

const from: [number, number] = [0, 0]
const to: [number, number] = [0, 0]

/** Hands `emit` the pieces a straight line becomes. A line that would have to cross the bubble is cut at its edge. */
export function bendSegment(
  x1: number, y1: number, x2: number, y2: number, mx: number, my: number, strength: number,
  emit: (x1: number, y1: number, x2: number, y2: number) => void, depth = 0,
) {
  if (strength <= 0 || distance(mx, my, x1, y1, x2, y2) >= LENS.reach) {
    emit(x1, y1, x2, y2)
    return
  }
  bend(x1, y1, mx, my, strength, from)
  bend(x2, y2, mx, my, strength, to)
  const ax = from[0], ay = from[1], bx = to[0], by = to[1]
  if (depth < DEPTH && (Math.hypot(x2 - x1, y2 - y1) > PIECE || Math.hypot(bx - ax, by - ay) > PIECE * 1.5)) {
    const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2
    bendSegment(x1, y1, cx, cy, mx, my, strength, emit, depth + 1)
    bendSegment(cx, cy, x2, y2, mx, my, strength, emit, depth + 1)
    return
  }
  if (distance(mx, my, ax, ay, bx, by) >= LENS.inner * strength * 0.9) emit(ax, ay, bx, by)
}
