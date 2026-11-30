import { expect, test } from '@playwright/test'
import { STOPS } from '../../lib/schematic/content'
import { discard, flush, setViewport } from '../../lib/schematic/kit'
import { CAPACITY } from '../../lib/schematic/renderer'
import { poseCamera } from '../../lib/schematic/stop-runtime'
import { SCENES } from '../../lib/schematic/stops'

for (const scene of SCENES) {
  const copy = STOPS.find(stop => stop.id === scene.id)!

  test(`${scene.id}: captions and legend line up with the copy`, () => {
    expect(scene.stepAt).toHaveLength(copy.steps.length - 1)
    expect(scene.legendAt).toHaveLength(copy.legend?.length ?? 0)
  })

  test(`${scene.id}: draws finite numbers at every position, within half a frame`, () => {
    for (const [w, h] of [[1440, 900], [390, 844]]) {
      setViewport(w, h)
      for (const q of [0, 0.25, 0.5, 0.75, 1]) {
        discard()
        poseCamera(scene, q, { W: w, H: h, phone: w < 720, motion: true, par: { x: 0, y: 0 }, mouse: { x: 0, y: 0, on: false } }, 0, 0)
        expect(typeof scene.draw(q, 1)).toBe('object')
        let count = 0
        let broken = 0
        const check = (...values: unknown[]) => {
          count++
          if (values.some(value => typeof value === 'number' && !Number.isFinite(value))) broken++
        }
        flush(1, { segment: check, dot: check, glint: check })
        const where = `${w}px at q=${q}`
        expect(broken, where).toBe(0)
        if (q > 0) expect(count, where).toBeGreaterThan(20) // Leading starts empty: its chair appears at 0.05
        expect(count, where).toBeLessThan(CAPACITY / 2) // two stops and the joins can share a frame
      }
    }
  })
}
