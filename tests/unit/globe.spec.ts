import { expect, test } from '@playwright/test'
import { JOURNEY, STOPS } from '../../lib/schematic/content'
import { RAD, discard, flush, setCam, setLight, setViewport } from '../../lib/schematic/kit'
import { createOffDuty } from '../../lib/schematic/stops/offduty'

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
