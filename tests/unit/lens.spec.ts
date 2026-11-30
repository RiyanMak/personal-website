import { expect, test } from '@playwright/test'
import { LENS, bend, bendSegment } from '../../lib/schematic/lens'
import { createRenderer } from '../../lib/schematic/renderer'

const MX = 500, MY = 400
const away = (x: number, y: number) => Math.hypot(x - MX, y - MY)

function pieces(x1: number, y1: number, x2: number, y2: number, strength = 1) {
  const out: number[][] = []
  bendSegment(x1, y1, x2, y2, MX, MY, strength, (...piece) => { out.push(piece) })
  return out
}

// the closest any drawn piece comes to the pointer, sampling along each piece
const closest = (list: number[][]) =>
  Math.min(...list.flatMap(([ax, ay, bx, by]) => Array.from({ length: 21 }, (_, i) => away(ax + ((bx - ax) * i) / 20, ay + ((by - ay) * i) / 20))))

test('no point gets closer to the pointer than the bubble', () => {
  for (const r of [0, 1, 30, 100, 219]) {
    const [x, y] = bend(MX + r, MY, MX, MY, 1, [0, 0])
    expect(away(x, y), `from ${r}px`).toBeGreaterThanOrEqual(LENS.inner - 1e-6)
  }
})

test('beyond its reach, and at no strength, nothing moves', () => {
  expect(bend(MX + LENS.reach + 5, MY, MX, MY, 1, [0, 0])).toEqual([MX + LENS.reach + 5, MY])
  expect(bend(MX + 3, MY, MX, MY, 0, [0, 0])).toEqual([MX + 3, MY])
  expect(pieces(0, 0, 100, 0)).toEqual([[0, 0, 100, 0]])
})

test('a line passing close bends round the bubble and still joins its two ends', () => {
  const list = pieces(0, MY + 12, 1000, MY + 12)
  expect(closest(list)).toBeGreaterThan(LENS.inner * 0.85)
  expect(list[0].slice(0, 2)).toEqual([0, MY + 12])
  expect(list.at(-1)!.slice(2)).toEqual([1000, MY + 12])
  expect(Math.max(...list.map(p => p[1])) - MY).toBeGreaterThan(LENS.inner * 0.85)
})

test('a line aimed straight at the pointer stops at the bubble instead of crossing it', () => {
  const list = pieces(0, MY, 1000, MY)
  expect(list.length).toBeGreaterThan(2)
  expect(closest(list)).toBeGreaterThan(LENS.inner * 0.85)
})

test('the renderer bends what it draws while the pointer is there', () => {
  const r = createRenderer()
  r.setLens(MX, MY, 1)
  r.begin([255, 255, 255], [255, 255, 255])
  r.segment(0, MY + 12, 1000, MY + 12, 1, false, false, 1)
  r.segment(0, 0, 100, 0, 1, false, false, 1) // far away
  r.dot(MX, MY, 2, 1)
  r.end()
  expect(r.stats().count).toBeGreaterThan(10)
  const dot = r.primitive(r.stats().count - 1)
  expect(away(dot.ends[0], dot.ends[1])).toBeCloseTo(LENS.inner, 2)
  r.setLens(0, 0, 0)
  r.begin([255, 255, 255], [255, 255, 255])
  r.segment(0, MY + 12, 1000, MY + 12, 1, false, false, 1)
  r.end()
  expect(r.stats().count).toBe(1)
})
