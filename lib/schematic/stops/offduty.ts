// Stop 07: Off duty. A globe drawn in the page's own lines: continents, a mark at Riyan's city, and an arc to each of
// Riyan's places (HOME and PLACES in ../content.ts). Coastlines come from Natural Earth (see coastline.ts).
import { HOME, PLACES, type Place } from '../content'
import { L, RAD, TAU, Y0, clamp, eInOut, eye, glint, lerp, live, mkPath, pulse, ring, span, type Vec3 } from '../kit'
import { COASTLINE } from './coastline'
import type { SceneDef, Tag } from './types'

const CENTRE: Vec3 = [0, Y0 + 2, 0]
const R = 2.6
const EL = 10 // the camera's height above the horizon, in degrees
const ARC_STEPS = 32
const NEAR = 8 * RAD // places closer to home than this share a patch of screen: zoom in and part their labels

type View = { lat: number; lon: number }

// A point on a sphere of radius 1: longitude 0 faces the viewer (+z), north is up.
function unit(lat: number, lon: number): Vec3 {
  const phi = lat * RAD, lambda = lon * RAD
  return [Math.cos(phi) * Math.sin(lambda), Math.sin(phi), Math.cos(phi) * Math.cos(lambda)]
}

const COASTS: Vec3[][] = COASTLINE.map(run => Array.from({ length: run.length / 2 }, (_, i) => unit(run[i * 2 + 1], run[i * 2])))
const GRID: Vec3[][] = [
  ...[-60, -30, 0, 30, 60].map(lat => Array.from({ length: 61 }, (_, i) => unit(lat, i * 6))),
  ...Array.from({ length: 12 }, (_, m) => Array.from({ length: 31 }, (_, i) => unit(-90 + i * 6, m * 30))),
]

// Turns the globe so that `view` meets the camera. Writes into `out`, so drawing allocates nothing per point.
const angles = { ca: 1, sa: 0, cd: 1, sd: 0 }
function aim(view: View) {
  const a = -view.lon * RAD, d = (EL - view.lat) * RAD
  angles.ca = Math.cos(a); angles.sa = Math.sin(a); angles.cd = Math.cos(d); angles.sd = Math.sin(d)
}
function turn(u: Vec3, scale: number, normal: Vec3, out: Vec3) {
  const x = u[0] * angles.ca + u[2] * angles.sa, z0 = u[2] * angles.ca - u[0] * angles.sa
  normal[0] = x
  normal[1] = u[1] * angles.cd + z0 * angles.sd
  normal[2] = z0 * angles.cd - u[1] * angles.sd
  for (let i = 0; i < 3; i++) out[i] = CENTRE[i] + normal[i] * R * scale
}
const facing = (normal: Vec3, at: Vec3, from: Vec3) => normal[0] * (from[0] - at[0]) + normal[1] * (from[1] - at[1]) + normal[2] * (from[2] - at[2]) > 0

const n: Vec3 = [0, 0, 0]
const p: Vec3 = [0, 0, 0]
const q0: Vec3 = [0, 0, 0]

function drawRuns(runs: Vec3[][], front: number, back: number) {
  const camera = eye()
  for (const run of runs) {
    turn(run[0], 1, n, q0)
    for (let i = 1; i < run.length; i++) {
      turn(run[i], 1, n, p)
      L(q0[0], q0[1], q0[2], p[0], p[1], p[2], facing(n, p, camera) ? front : back)
      q0[0] = p[0]; q0[1] = p[1]; q0[2] = p[2]
    }
  }
}

// The circle where the sphere's edge is, as the camera sees it.
function drawEdge(alpha: number) {
  const camera = eye()
  const to: Vec3 = [camera[0] - CENTRE[0], camera[1] - CENTRE[1], camera[2] - CENTRE[2]]
  const d = Math.hypot(...to), nx = to[0] / d, ny = to[1] / d, nz = to[2] / d
  const side = Math.hypot(nz, nx), ux = nz / side, uz = -nx / side
  const vx = ny * uz, vy = nz * ux - nx * uz, vz = -ny * ux
  const radius = R * Math.sqrt(1 - (R / d) ** 2), push = (R * R) / d
  let px = 0, py = 0, pz = 0
  for (let i = 0; i <= 72; i++) {
    const c = Math.cos((i / 72) * TAU) * radius, s = Math.sin((i / 72) * TAU) * radius
    const x = CENTRE[0] + nx * push + ux * c + vx * s, y = CENTRE[1] + ny * push + vy * s, z = CENTRE[2] + nz * push + uz * c + vz * s
    if (i) L(px, py, pz, x, y, z, alpha)
    px = x; py = y; pz = z
  }
}

// A great-circle arc from a to b, lifted off the surface, as unit directions and their heights.
function arc(a: Vec3, b: Vec3) {
  const omega = Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1))
  const lift = 0.06 + 0.22 * (omega / Math.PI)
  return Array.from({ length: ARC_STEPS + 1 }, (_, i) => {
    const s = i / ARC_STEPS
    const wa = omega < 1e-4 ? 1 - s : Math.sin((1 - s) * omega) / Math.sin(omega)
    const wb = omega < 1e-4 ? s : Math.sin(s * omega) / Math.sin(omega)
    const u: Vec3 = [a[0] * wa + b[0] * wb, a[1] * wa + b[1] * wb, a[2] * wa + b[2] * wb]
    return { u, height: 1 + lift * Math.sin(Math.PI * s) }
  })
}

// The way round the globe from one longitude to another that is shorter.
const lonToward = (from: number, to: number) => from + ((((to - from) % 360) + 540) % 360) - 180
const blend = (a: View, b: View, k: number): View => ({ lat: lerp(a.lat, b.lat, k), lon: lerp(a.lon, lonToward(a.lon, b.lon), k) })

export interface GlobeScene extends SceneDef { centre: Vec3 }

export function createOffDuty(places: Place[], base: Place): GlobeScene {
  const home = unit(base.lat, base.lon)
  const arrive = places.length ? 0.45 : 0.66 // when the globe has turned to the base
  const starts = places.map((_, i) => 0.6 + (0.4 * i) / places.length)
  const arcs = places.map(place => arc(home, unit(place.lat, place.lon)))
  // while an arc draws, the globe faces its middle so both ends can be seen
  const middles: View[] = places.map(place => {
    const far = unit(place.lat, place.lon), m: Vec3 = [home[0] + far[0], home[1] + far[1], home[2] + far[2]]
    const length = Math.hypot(...m) || 1
    return { lat: Math.asin(m[1] / length) / RAD, lon: Math.atan2(m[0], m[2]) / RAD }
  })
  const spots = [home, ...places.map(place => unit(place.lat, place.lon))]
  const near = spots.map((spot, i) => i > 0 && Math.acos(clamp(home[0] * spot[0] + home[1] * spot[1] + home[2] * spot[2], -1, 1)) < NEAR)
  const crowded = near.some(Boolean)
  const above = '-180%' // clear of the pin it names, which faces the viewer head on
  const tags: Tag[] = [
    // with a neighbour, home's label goes below and left of its pin and the neighbour's above and right
    { id: 'BASE', t: base.name, at: [0, 0, 0], ...(crowded ? { ax: '-100%', ay: '60%' } : { ay: above }) },
    ...places.map((place, i) => ({ id: `T${i}`, t: place.name, at: [0, 0, 0] as Vec3, from: starts[i], ...(near[i + 1] ? { ax: '0%', ay: above } : { ay: above }) })),
  ]
  // how far into a close-up the camera is: 1 while a neighbour of home has the stage
  const closeness = (q: number) =>
    places.reduce((most, _, i) => (near[i + 1] ? Math.max(most, span(q, starts[i] - 0.1, starts[i] + 0.04) - span(q, starts[i] + 0.18, starts[i] + 0.3)) : most), 0)

  function viewAt(q: number): View {
    let view = blend({ lat: 15, lon: base.lon - 150 }, base, eInOut(span(q, 0, arrive)))
    middles.forEach((middle, i) => {
      view = blend(view, middle, eInOut(span(q, starts[i], starts[i] + 0.24 / places.length)))
    })
    return view
  }

  function drawArc(i: number, progress: number, t: number) {
    const camera = eye()
    const path: Vec3[] = []
    const last = Math.ceil(progress * ARC_STEPS)
    for (let k = 0; k <= last; k++) {
      turn(arcs[i][k].u, arcs[i][k].height, n, p)
      path.push([p[0], p[1], p[2]])
      if (k) L(path[k - 1][0], path[k - 1][1], path[k - 1][2], p[0], p[1], p[2], facing(n, p, camera) ? 0.95 : 0.15, 1)
    }
    if (progress < 1) glint(p[0], p[1], p[2], 2.6)
    else if (live) pulse(mkPath(path), (t * 0.22 + i * 0.31) % 1, 0.12)
  }

  return {
    id: 'offduty',
    centre: CENTRE,
    warm: 0.5,
    stepAt: places.length ? [0.15, 0.3, 0.45, ...starts] : [0.2, 0.4, 0.58],
    legendAt: [],
    tags,
    floor: [-8, 8, -5, 4],
    entry: [CENTRE[0], CENTRE[1] + R, CENTRE[2]],
    exit: [0, 0, 0],
    camera: (q, phone) => {
      const dist = lerp(phone ? 30 : 17, phone ? 22 : 13.5, eInOut(clamp(closeness(q)))) // stays clear of the title and caption
      return { x: 0, z: 0, y: CENTRE[1], az: 0, el: EL, dist, cx: phone ? 0.5 : 0.6, cy: phone ? 0.6 : 0.55, lx: 0, lz: 0, lr2: 60 }
    },
    draw(q, t) {
      const view = viewAt(q)
      aim({ lat: view.lat, lon: view.lon + (live && q >= arrive ? Math.sin(t * 0.25) * 3 : 0) })
      const grown = 0.4 + 0.6 * span(q, 0, 0.12)
      drawRuns(GRID, 0.26 * grown, 0.07 * grown)
      drawRuns(COASTS, 0.95 * grown, 0.13 * grown)
      drawEdge(0.7 * grown)
      // it stands on a stem like every other node on the page
      L(0, 0, 0, 0, CENTRE[1] - R, 0, 0.5)
      ring(0, 0, 0, 1.1, 0.3, 0, 2)

      const done: Record<string, number> = { BASE: span(q, arrive - 0.16, arrive) }
      places.forEach((_, i) => {
        done[`T${i}`] = span(q, starts[i] + 0.08 / places.length, starts[i] + 0.34 / places.length)
        if (done[`T${i}`] > 0) drawArc(i, done[`T${i}`], t)
      })

      const camera = eye()
      spots.forEach((spot, i) => {
        turn(spot, 1, n, p)
        const seen = facing(n, p, camera)
        turn(spot, 1.09, n, q0)
        const reached = i === 0 ? done.BASE : done[`T${i - 1}`]
        if (seen && reached > 0) {
          L(p[0], p[1], p[2], q0[0], q0[1], q0[2], 1, 1, 0, 1)
          glint(q0[0], q0[1], q0[2], i === 0 ? 3.4 : 2.6)
        }
        turn(spot, 1.15, n, q0)
        tags[i].hidden = !seen || reached <= 0
        tags[i].at[0] = q0[0]; tags[i].at[1] = q0[1]; tags[i].at[2] = q0[2]
      })
      return done
    },
  }
}

export default createOffDuty(PLACES, HOME)
