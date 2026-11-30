import { expect, test } from '@playwright/test'
import { JOURNEY, STOPS } from '../../lib/schematic/content'
import { RAD, discard, flush, project, setViewport } from '../../lib/schematic/kit'
import { poseCamera } from '../../lib/schematic/stop-runtime'
import { createOffDuty } from '../../lib/schematic/stops/offduty'

function frame(scene: ReturnType<typeof createOffDuty>, q: number) {
  setViewport(1440, 900)
  discard()
  poseCamera(scene, q, { W: 1440, H: 900, phone: false, motion: true, par: { x: 0, y: 0 }, mouse: { x: 0, y: 0, on: false } }, 0, 0)
  scene.draw(q, 0)
  let count = 0
  const add = () => { count++ }
  flush(1, { segment: add, dot: add, glint: add })
  return count
}
const shown = (scene: ReturnType<typeof createOffDuty>) => scene.tags.filter(t => !t.hidden).map(t => t.t)

test('the journey is Mumbai, then Austin, then Dallas', () => {
  expect(JOURNEY.map(p => p.name)).toEqual(['Mumbai', 'Austin', 'Dallas'])
  const scene = createOffDuty(JOURNEY)
  frame(scene, 0.1)
  expect(shown(scene)).toEqual(['Mumbai'])
  frame(scene, 0.55)
  expect(shown(scene)).toContain('Austin')
  expect(shown(scene)).not.toContain('Dallas')
  frame(scene, 1)
  expect(shown(scene)).toEqual(expect.arrayContaining(['Austin', 'Dallas']))
})

test('it takes its time: long scroll, captions matching the stages, and arcs that grow', () => {
  const copy = STOPS.find(stop => stop.id === 'offduty')!
  const scene = createOffDuty(JOURNEY)
  expect(copy.length).toBeGreaterThanOrEqual(7)
  expect(scene.stepAt).toHaveLength(copy.steps.length - 1)
  expect(copy.steps.slice(0, 3)).toEqual(JOURNEY.map(p => p.caption))
  expect(frame(scene, 0.45)).toBeGreaterThan(frame(scene, 0.12))
})

test('arriving in Dallas, the flight from Austin is big enough to see', () => {
  for (const [width, height, phone, least] of [[1440, 900, false, 150], [390, 844, true, 80]] as const) {
    const scene = createOffDuty(JOURNEY)
    setViewport(width, height)
    discard()
    poseCamera(scene, 1, { W: width, H: height, phone, motion: true, par: { x: 0, y: 0 }, mouse: { x: 0, y: 0, on: false } }, 0, 0)
    scene.draw(1, 0)
    const [, austin, dallas] = scene.tags.map(tag => { const at = project(...tag.at)!; return [at.x, at.y] })
    expect(Math.hypot(austin[0] - dallas[0], austin[1] - dallas[1])).toBeGreaterThan(least)
    discard()
  }
})

test('the magnifier keeps what it draws inside the globe’s outline', () => {
  const scene = createOffDuty(JOURNEY)
  setViewport(1440, 900)
  discard()
  poseCamera(scene, 1, { W: 1440, H: 900, phone: false, motion: true, par: { x: 0, y: 0 }, mouse: { x: 0, y: 0, on: false } }, 0, 0)
  // the outline as the camera sees it: the extent of the globe before any magnifying
  const [cx, cy, cz] = scene.centre, r = scene.entry[1] - cy
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity
  for (let lat = -90; lat <= 90; lat++) {
    for (let lon = 0; lon < 360; lon += 2) {
      const p = project(cx + r * Math.cos(lat * RAD) * Math.sin(lon * RAD), cy + r * Math.sin(lat * RAD), cz + r * Math.cos(lat * RAD) * Math.cos(lon * RAD))!
      left = Math.min(left, p.x); right = Math.max(right, p.x); top = Math.min(top, p.y); bottom = Math.max(bottom, p.y)
    }
  }
  scene.draw(1, 0)
  const x = (left + right) / 2, y = (top + bottom) / 2, rx = (right - left) / 2, ry = (bottom - top) / 2
  let worst = 0 // pixels past the outline, in its upper half (the stem and floor ring are below it on purpose)
  const check = (px: number, py: number) => { if (py < y) worst = Math.max(worst, (Math.hypot((px - x) / rx, (py - y) / ry) - 1) * rx) }
  flush(1, { segment: (x1, y1, x2, y2) => { check(x1, y1); check(x2, y2) }, dot: () => {}, glint: () => {} })
  expect(worst).toBeLessThan(1.5)
})

test('the same place twice running does not blank the globe', () => {
  for (const place of JOURNEY) {
    const scene = createOffDuty([place, { ...place, name: 'Again' }])
    expect(frame(scene, 1), place.name).toBeGreaterThan(50)
    expect(scene.tags.every(tag => tag.at.every(Number.isFinite)), place.name).toBe(true)
  }
})

test('magnified, a far-off place is not labelled over the page', () => {
  const [mumbai, austin, dallas] = JOURNEY
  const scene = createOffDuty([mumbai, { name: 'New York', lat: 40.71, lon: -74.01, caption: 'Test data.' }, austin, dallas])
  frame(scene, 1)
  expect(shown(scene)).toEqual(['Austin', 'Dallas'])
})

test('the globe never whips round: no place swings far in one small step of scrolling', () => {
  const scene = createOffDuty(JOURNEY)
  const heading = (i: number) => {
    const out = scene.tags[i].at.map((v, axis) => v - scene.centre[axis])
    const length = Math.hypot(...out)
    return out.map(v => v / length)
  }
  let worst = 0, before: number[][] = []
  for (let q = 0.02; q <= 0.8; q += 0.005) { // 0.005 of the stop is about a quarter of a wheel notch
    frame(scene, q)
    const now = JOURNEY.map((_, i) => heading(i))
    before.forEach((was, i) => { worst = Math.max(worst, Math.acos(Math.min(1, was[0] * now[i][0] + was[1] * now[i][1] + was[2] * now[i][2])) / RAD) })
    before = now
  }
  expect(worst).toBeLessThan(5)
})

test('a fourth place gets its own leg and caption, one after the others', () => {
  const scene = createOffDuty([...JOURNEY, { name: 'Fourth', lat: 0, lon: 0, caption: 'Test data.' }])
  expect(scene.stepAt).toHaveLength(6)
  scene.stepAt.slice(1).forEach((at, i) => expect(at).toBeGreaterThan(scene.stepAt[i]))
  expect(scene.stepAt.at(-1)).toBeLessThan(1)
})
