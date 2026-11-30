import { expect, test } from '@playwright/test'
import { L, discard, flush, keyed, line2, project, setCam, setLight, setViewport, span } from '../../lib/schematic/kit'

const recorder = () => {
  const segs: unknown[][] = []
  return { segs, sink: { segment: (...args: unknown[]) => { segs.push(args) }, dot() {}, glint() {} } }
}

test.beforeEach(() => {
  setViewport(1440, 900)
  setCam(0, 0, 0, 0, 0, 10, 500, 400)
  setLight(0, 0, 49, 0)
  discard()
})

test('projects through the same pinhole as the prototype', () => {
  expect(project(0, 0, 0)).toMatchObject({ x: 500, y: 400, z: 10 })
  expect(project(1, 0, 0)!.x).toBeCloseTo(656.934, 2)
  expect(project(0, 1, 0)!.y).toBeCloseTo(243.066, 2)
})

test('a line reaches the sink with its width, and alpha scaled by the layer', () => {
  const { segs, sink } = recorder()
  L(0, 0, 0, 1, 0, 0, 1)
  flush(0.5, sink)
  expect(segs).toHaveLength(1)
  expect(segs[0].slice(4, 7)).toEqual([1, false, false])
  expect(segs[0][7] as number).toBeCloseTo((14 / 15) * 0.5, 5)
})

test('a line behind the camera draws nothing', () => {
  const { segs, sink } = recorder()
  L(0, 0, 11, 1, 0, 11, 1)
  flush(1, sink)
  expect(segs).toHaveLength(0)
})

test('stage helpers', () => {
  expect(keyed(0.5, [[0, 0], [1, 10]])).toBe(5)
  expect(span(0.5, 0.4, 0.6)).toBeCloseTo(0.5)
})

test('wires that share a stretch are painted once, as the canvas painted one path', () => {
  const { segs, sink } = recorder()
  line2(0, 0, 100, 0, 1)
  line2(150, 0, 50, 0, 1) // overlaps, and runs the other way
  line2(150, 0, 200, 0, 1) // carries on from the end
  line2(0, 10, 100, 10, 1) // a different line
  flush(1, sink)
  expect(segs.map(s => s.slice(0, 4))).toEqual([[0, 0, 200, 0], [0, 10, 100, 10]])
})
