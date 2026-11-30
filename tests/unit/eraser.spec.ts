import { expect, test } from '@playwright/test'
import { ERASER } from '../../lib/schematic/eraser'
import { createRenderer } from '../../lib/schematic/renderer'

const MX = 500, MY = 400
const drawn = (r: ReturnType<typeof createRenderer>) => Array.from({ length: r.stats().count }, (_, i) => r.primitive(i))
const isLine = (p: { rgba: number[] }) => p.rgba[0] > 0.9 && p.rgba[1] > 0.9 && p.rgba[2] > 0.9

function frame(strength: number) {
  const r = createRenderer()
  r.setLens(MX, MY, strength)
  r.begin([255, 255, 255], [255, 36, 64])
  r.segment(0, MY, 1000, MY, 1, false, false, 1) // through the cursor
  r.segment(0, 0, 100, 0, 1, false, false, 1) // far away
  r.dot(MX, MY, 2, 1)
  r.end()
  return drawn(r)
}

test('the cursor erases what lies under it, in purple whatever the page colour', () => {
  const list = frame(1)
  const lines = list.filter(isLine)
  const closest = Math.min(...lines.map(p => Math.min(Math.hypot(p.ends[0] - MX, p.ends[1] - MY), Math.hypot(p.ends[2] - MX, p.ends[3] - MY))))
  expect(closest).toBeGreaterThanOrEqual(ERASER.hole - 6)
  expect(lines.some(p => p.ends[0] === 0 && p.ends[1] === 0 && p.ends[2] === 100)).toBe(true)
  expect(list.some(p => Math.abs(p.rgba[2] - 1) < 0.01 && Math.abs(p.rgba[0] - 162 / 255) < 0.01)).toBe(true)
})

test('with no cursor nothing is cut', () => {
  expect(frame(0)).toHaveLength(3)
})
