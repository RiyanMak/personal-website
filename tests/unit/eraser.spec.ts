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

function wire(x1: number, y1: number, x2: number, y2: number, dashed: boolean, mx: number, my: number) {
  const r = createRenderer()
  r.setLens(mx, my, 1)
  r.begin([255, 255, 255], [255, 36, 64])
  r.segment(x1, y1, x2, y2, 1, dashed, false, 1)
  r.end()
  return drawn(r).filter(isLine)
}

test('a long diagonal wire passing well away from the cursor is left whole', () => {
  expect(wire(0, 0, 1000, 800, true, 800, 100)).toHaveLength(1)
})

test('a dashed wire keeps its pattern where it is cut', () => {
  const pieces = wire(0, MY, 1000, MY, true, MX, MY)
  expect(pieces.length).toBeGreaterThan(1)
  // the shader restarts its 8 px dash cycle on every piece, so each piece has to begin on a cycle boundary
  expect(pieces.filter(p => p.ends[0] % 8 !== 0)).toEqual([])
})

test('nothing is drawn at the cursor itself: no orb, ring or motes', () => {
  expect(wire(0, 0, 100, 0, false, MX, MY)).toHaveLength(1) // the one far wire
  const r = createRenderer()
  r.setLens(MX, MY, 1)
  r.begin([255, 255, 255], [255, 36, 64])
  r.end()
  expect(r.stats().count).toBe(0)
})

test('both torn ends of a cut wire glow purple, wherever the cursor happens to be on it', () => {
  for (const mx of [500, 502, 504, 506, 508]) {
    const r = createRenderer()
    r.setLens(mx, MY, 1)
    r.begin([255, 255, 255], [255, 36, 64])
    r.segment(0, MY, 1000, MY, 1, false, false, 1)
    r.end()
    const purple = drawn(r).filter(p => !isLine(p))
    expect(purple.some(p => p.ends[2] < mx), `left end, cursor at ${mx}`).toBe(true)
    expect(purple.some(p => p.ends[0] > mx), `right end, cursor at ${mx}`).toBe(true)
  }
})
