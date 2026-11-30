import { expect, test } from '@playwright/test'
import { CAPACITY, createRenderer } from '../../lib/schematic/renderer'

const close = (actual: number[], expected: number[]) => {
  expect(actual).toHaveLength(expected.length)
  expected.forEach((value, i) => expect(actual[i], `value ${i} of ${actual}`).toBeCloseTo(value, 4))
}

test('primitives keep their painting order, in plain colour with their own opacity', () => {
  const r = createRenderer()
  r.begin([236, 234, 226], [166, 120, 255])
  r.dot(5, 6, 2, 0.5)
  r.segment(0, 0, 10, 0, 1, true, true, 0.25)
  r.glint(3, 4, 2.6, 1)
  r.end()
  expect(r.stats()).toEqual({ count: 3, dropped: 0 })

  const [dot, line, glint] = [0, 1, 2].map(i => r.primitive(i))
  close(dot.ends, [5, 6, 5, 6])
  close(dot.rgba, [236 / 255, 234 / 255, 226 / 255, 0.5])
  close(dot.form, [1, 1, 0]) // half size, square
  close(line.ends, [0, 0, 10, 0])
  close(line.rgba, [166 / 255, 120 / 255, 1, 0.25])
  close(line.form, [1.15 / 2, 0, 1]) // half width, line, dashed
  close(glint.form, [2.6, 2, 0]) // radius, disc
})

test('a full frame drops the extra and says so', () => {
  const r = createRenderer()
  r.begin([255, 255, 255], [255, 255, 255])
  for (let i = 0; i <= CAPACITY; i++) r.segment(0, 0, 1, 1, 0, false, false, 1)
  r.end()
  expect(r.stats()).toEqual({ count: CAPACITY, dropped: 1 })
})

test('each frame starts empty', () => {
  const r = createRenderer()
  r.begin([255, 255, 255], [255, 255, 255])
  r.segment(0, 0, 1, 1, 2, false, false, 1)
  r.end()
  r.begin([255, 255, 255], [255, 255, 255])
  r.end()
  expect(r.stats()).toEqual({ count: 0, dropped: 0 })
})
