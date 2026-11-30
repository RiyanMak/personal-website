import { expect, test } from '@playwright/test'
import { SEGMENT_CAPACITY, createRenderer } from '../../lib/schematic/renderer'

test('a segment lands in its batch, coloured and dimmed', () => {
  const r = createRenderer()
  r.begin([236, 234, 226], [166, 120, 255])
  r.segment(0, 0, 10, 0, 1, false, true, 0.5)
  r.end()
  expect(r.stats()).toEqual({ segments: 1, dropped: 0 })
  const batch = r.batch(1, false)
  expect(batch.count).toBe(1)
  expect([...batch.positions.slice(0, 6)]).toEqual([0, 0, 0, 10, 0, 0])
  expect(batch.colors[0]).toBeCloseTo((166 / 255) * 0.5, 4)
  expect(r.batch(1, true).count).toBe(0)
})

test('a full batch drops the extra and says so', () => {
  const r = createRenderer()
  r.begin([255, 255, 255], [255, 255, 255])
  for (let i = 0; i <= SEGMENT_CAPACITY; i++) r.segment(0, 0, 1, 1, 0, false, false, 1)
  r.end()
  expect(r.stats()).toEqual({ segments: SEGMENT_CAPACITY, dropped: 1 })
})

test('each frame starts empty', () => {
  const r = createRenderer()
  r.begin([255, 255, 255], [255, 255, 255])
  r.segment(0, 0, 1, 1, 2, false, false, 1)
  r.end()
  r.begin([255, 255, 255], [255, 255, 255])
  r.end()
  expect(r.stats()).toEqual({ segments: 0, dropped: 0 })
  expect(r.batch(2, false).count).toBe(0)
})
