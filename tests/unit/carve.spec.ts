import { expect, test } from '@playwright/test'
import { CARVE, holeRadius, shot } from '../../lib/schematic/carve'

const W = 1440, H = 900, X = 400, Y = 300
const apart = (s: ReturnType<typeof shot>) => Math.hypot(s.blue.x - s.red.x, s.blue.y - s.red.y)

test('Blue and Red circle the pointer from either side and close in, with no hole yet', () => {
  const R = holeRadius(W, H)
  const first = shot(0, 1.7, X, Y, W, H)
  expect(Math.hypot(first.blue.x - X, first.blue.y - Y)).toBeCloseTo(R * 2.4, 3)
  expect(first.blue.x + first.red.x).toBeCloseTo(2 * X, 3) // opposite each other
  expect(first.blue.y + first.red.y).toBeCloseTo(2 * Y, 3)
  expect(first.hole.r).toBe(0)
  const later = shot(CARVE.make * 0.6, 1.7, X, Y, W, H)
  const last = shot(CARVE.make - 0.001, 1.7, X, Y, W, H)
  expect(apart(later)).toBeLessThan(apart(first))
  expect(apart(last)).toBeLessThan(R * 0.01)
  expect(last.hole.r).toBe(0)
})

test('once they meet, Hollow Purple is a hole at the pointer that flashes as it is made', () => {
  const R = holeRadius(W, H)
  const made = shot(CARVE.make, 0, X, Y, W, H)
  expect(made.blue.r + made.red.r).toBe(0)
  expect(made.hole).toEqual({ x: X, y: Y, r: R })
  expect(made.flash).toBeGreaterThan(0.5)
  expect(shot(CARVE.make + 0.05, 0, X, Y, W, H).flash).toBe(0)
  const carving = shot(0.5, 0, X, Y, W, H)
  expect(carving.hole.r).toBeCloseTo(R, 6) // the size it carves at
  // its glow is bright as it is made, then dims, so a link under the cursor can be read
  expect(made.core).toBeCloseTo(0.5, 6)
  expect(carving.core).toBeGreaterThan(0)
  expect(carving.core).toBeLessThanOrEqual(0.15)
})

test('by the end the hole covers the farthest corner, with nothing glowing in it', () => {
  const end = shot(1, 0, X, Y, W, H)
  expect(end.hole.r).toBeGreaterThanOrEqual(Math.hypot(W - X, H - Y) + 40)
  expect(shot(1, 0, W - 100, H - 60, W, H).hole.r).toBeGreaterThanOrEqual(Math.hypot(W - 100, H - 60) + 40) // from the other side
  expect(end.core).toBe(0)
  expect(shot(CARVE.end, 0, X, Y, W, H).hole.r).toBeCloseTo(holeRadius(W, H), 6) // it waits for the end to grow
})
