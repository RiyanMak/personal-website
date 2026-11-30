import { expect, test } from '@playwright/test'
import { HOME, PLACES, STOPS } from '../../lib/schematic/content'
import { RAD, discard, eye, flush, setCam, setLight, setViewport } from '../../lib/schematic/kit'
import { createOffDuty } from '../../lib/schematic/stops/offduty'

const trips = [
  { name: 'Place A', lat: 51.5, lon: -0.1, caption: 'A.' },
  { name: 'Place B', lat: 35.7, lon: 139.7, caption: 'B.' },
  { name: 'Place C', lat: -33.9, lon: 151.2, caption: 'C.' },
]

function frame(scene: ReturnType<typeof createOffDuty>, q: number) {
  setViewport(1440, 900)
  discard()
  const c = scene.camera(q, false)
  setCam(c.x, c.y ?? 0.45, c.z, c.az * RAD, c.el * RAD, c.dist, 1440 * (c.cx ?? 0.53), 900 * (c.cy ?? 0.58))
  setLight(c.lx ?? c.x, c.lz ?? c.z, c.lr2 ?? 40, 0.2)
  scene.draw(q, 0)
  let count = 0
  const add = () => { count++ }
  flush(1, { segment: add, dot: add, glint: add })
  return count
}

test('the finished globe has turned the base towards the viewer', () => {
  const scene = createOffDuty([], HOME)
  frame(scene, 1)
  const tag = scene.tags.find(t => t.t === HOME.name)!
  expect(tag.hidden).toBeFalsy()
  const [ex, ey, ez] = eye()
  const toTag = Math.hypot(tag.at[0] - ex, tag.at[1] - ey, tag.at[2] - ez)
  const toCentre = Math.hypot(scene.centre[0] - ex, scene.centre[1] - ey, scene.centre[2] - ez)
  expect(toTag).toBeLessThan(toCentre)
})

test('each place adds an arc from the base, and its own label and caption', () => {
  const bare = createOffDuty([], HOME)
  const travelled = createOffDuty(trips, HOME)
  expect(frame(travelled, 1)).toBeGreaterThan(frame(bare, 1) + 3 * 10)
  expect(travelled.tags.map(t => t.t)).toEqual([HOME.name, 'Place A', 'Place B', 'Place C'])
  expect(travelled.stepAt).toHaveLength(bare.stepAt.length + trips.length)
})

test('the captions on the page match the globe’s stages', () => {
  const copy = STOPS.find(stop => stop.id === 'offduty')!
  expect(createOffDuty(PLACES, HOME).stepAt).toHaveLength(copy.steps.length - 1)
})

test('the globe ends with every one of the three places in sight', () => {
  const scene = createOffDuty(PLACES, HOME)
  frame(scene, 1)
  expect(scene.tags.map(t => [t.t, Boolean(t.hidden)])).toEqual([['Austin', false], ['Dallas', false], ['Mumbai', false]])
})
