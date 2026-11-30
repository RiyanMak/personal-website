import { expect, test } from '@playwright/test'
import { STOPS } from '../../lib/schematic/content'
import { RAD, discard, flush, setCam, setLight, setViewport } from '../../lib/schematic/kit'
import { CAPACITY } from '../../lib/schematic/renderer'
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
        const c = scene.camera(q, w < 720)
        setCam(c.x, c.y ?? 0.45, c.z, c.az * RAD, c.el * RAD, c.dist, w * (c.cx ?? 0.53), h * (c.cy ?? 0.58))
        setLight(c.lx ?? c.x + 0.4, c.lz ?? c.z, c.lr2 ?? 40, 0.2)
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
