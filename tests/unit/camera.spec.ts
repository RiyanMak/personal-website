import { expect, test } from '@playwright/test'
import { L, RAD, Y0, discard, dot, flush, glint, hazeAt, project, setCam, setLight, setViewport } from '../../lib/schematic/kit'
import { createRenderer } from '../../lib/schematic/renderer'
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

function softness(draw: () => void) {
  setViewport(1440, 900)
  setCam(0, 0, 0, 0, 0, 10, 700, 450)
  setLight(0, 0, 400, 1)
  discard()
  draw()
  const soft: number[] = []
  flush(1, {
    segment: (_a, _b, _c, _d, _e, _f, _g, _h, s) => { soft.push(s ?? -1) },
    dot: (_x, _y, _size, _alpha, s) => { soft.push(s ?? -1) },
    glint: (_x, _y, _radius, _alpha, s) => { soft.push(s ?? -1) },
  })
  return soft
}

test('what is in focus stays sharp; lines, points and sparks far from it go soft', () => {
  expect(softness(() => L(-1, 0, 0, 1, 0, 0, 1))).toEqual([0])
  expect(softness(() => L(-1, 0, -9, 1, 0, -9, 1))[0]).toBeGreaterThan(0)
  expect(softness(() => dot(0, 0, 0, 1))).toEqual([0])
  expect(softness(() => dot(0, 0, 6, 1))[0]).toBeGreaterThan(0)
  expect(softness(() => glint(0, 0, -9))[0]).toBeGreaterThan(0)
})

test('the renderer keeps the softness it is given', () => {
  const r = createRenderer()
  r.begin([255, 255, 255], [255, 255, 255])
  r.segment(0, 0, 10, 0, 1, false, false, 1, 1.5)
  r.end()
  expect(r.primitive(0).soft).toBeCloseTo(1.5)
})

test('the drawing hazes only while scrolling fast, and never by much', () => {
  expect(hazeAt(0)).toBe(0)
  expect(hazeAt(120)).toBe(0)
  expect(hazeAt(900)).toBeGreaterThan(0)
  expect(hazeAt(-900)).toBe(hazeAt(900))
  expect(hazeAt(40_000)).toBeLessThanOrEqual(2.5)
})
