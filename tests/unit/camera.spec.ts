import { expect, test } from '@playwright/test'
import { RAD, Y0, project, setCam, setViewport } from '../../lib/schematic/kit'
import { poseCamera } from '../../lib/schematic/stop-runtime'
import { SCENES } from '../../lib/schematic/stops'

const view = (W: number, H: number, phone: boolean) => ({ W, H, phone, motion: true, par: { x: 0.4, y: -0.3 }, mouse: { x: 0, y: 0, on: false } })

test('in every project, the stem at each end of its wire stands dead upright on screen', () => {
  let checked = 0
  for (const [W, H, phone] of [[1440, 900, false], [390, 844, true]] as const) {
    setViewport(W, H)
    for (const scene of SCENES) for (const q of [0.05, 0.5, 0.9, 1]) {
      poseCamera(scene, q, view(W, H, phone), 3.7, 0)
      for (const [x, , z] of [scene.entry, scene.exit]) {
        const foot = project(x, 0, z)?.x
        const head = project(x, Y0, z)?.x
        if (foot === undefined || head === undefined) continue
        expect(Math.abs(head - foot), `${scene.id} at ${q}, ${W} wide`).toBeLessThan(0.01)
        checked++
      }
    }
  }
  expect(checked).toBeGreaterThan(80)
})

test('keeping lines upright does not move or resize what the camera looks at', () => {
  setViewport(1440, 900)
  const az = -30 * RAD, el = 24 * RAD
  const look = (upright: boolean) => {
    setCam(1, 0.45, -2, az, el, 14.5, 760, 520, upright)
    const at = (x: number, y: number, z: number) => { const p = project(x, y, z)!; return [p.x, p.y] }
    return [at(1, 0.45, -2), at(1 + 0.05 * Math.cos(az), 0.45, -2 - 0.05 * Math.sin(az)), at(1, 0.5, -2)].flat()
  }
  const tilted = look(false)
  look(true).forEach((value, i) => expect(value, `value ${i}`).toBeCloseTo(tilted[i], 1))
})
