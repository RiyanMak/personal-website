// Stop 07: Off duty. A globe drawn in the page's own lines, travelling Riyan's journey (JOURNEY in ../content.ts):
// it faces each place in turn while an arc grows to it. For a hop too short to see, the globe's own outline becomes a
// magnifier. Coastlines and the Texas outline come from Natural Earth (see coastline.ts).
import { JOURNEY, type Place } from '../content'
import { L, RAD, TAU, Y0, clamp, eInOut, eye, glint, lerp, live, mkPath, project, pulse, ring, sm, span, type Vec3 } from '../kit'
import { COASTLINE, TEXAS } from './coastline'
import type { SceneDef, Tag } from './types'

const CENTRE: Vec3 = [0, Y0 + 2, 0]
const R = 2.6
const EL = 10 // the camera's height above the horizon, in degrees
const ARC_STEPS = 32
const NEAR = 8 * RAD // places closer to home than this share a patch of screen: zoom in and part their labels
const CLOSE_UP = 0.4 // radians: a short hop is magnified until it looks like a hop of this size
const MAX_ZOOM = 12 // past this the coastlines are too coarse to show anything
const BOW = 0.18 // how far a short hop's path bows sideways, as a share of its length
const DIVE = 0.45, FLIGHT = 0.35 // shares of a short hop's leg: zoomed in by the first, flying from the second
const SIN_EL = Math.sin(EL * RAD), COS_EL = Math.cos(EL * RAD)

type View = { lat: number; lon: number }

// A point on a sphere of radius 1: longitude 0 faces the viewer (+z), north is up.
function unit(lat: number, lon: number): Vec3 {
  const phi = lat * RAD, lambda = lon * RAD
  return [Math.cos(phi) * Math.sin(lambda), Math.sin(phi), Math.cos(phi) * Math.cos(lambda)]
}

const trace = (run: number[]) => Array.from({ length: run.length / 2 }, (_, i) => unit(run[i * 2 + 1], run[i * 2]))
const COASTS: Vec3[][] = COASTLINE.map(trace)
const HOME: Vec3[][] = [trace(TEXAS)]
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
// the magnifier: how many times, how far into it (0 to 1), and the circle on screen it shows
const lens = { z: 1, k: 0, x: 0, y: 0, rx: 1, ry: 1 }
// Magnified, the sphere grows about the point facing the camera, while heights above it stay as they were.
function turn(u: Vec3, scale: number, normal: Vec3, out: Vec3) {
  const x = u[0] * angles.ca + u[2] * angles.sa, z0 = u[2] * angles.ca - u[0] * angles.sa
  normal[0] = x
  normal[1] = u[1] * angles.cd + z0 * angles.sd
  normal[2] = z0 * angles.cd - u[1] * angles.sd
  const s = 1 + (scale - 1) / lens.z
  out[0] = CENTRE[0] + normal[0] * s * R * lens.z
  out[1] = CENTRE[1] + R * (SIN_EL + (normal[1] * s - SIN_EL) * lens.z)
  out[2] = CENTRE[2] + R * (COS_EL + (normal[2] * s - COS_EL) * lens.z)
}
// how squarely a point of the surface looks at the camera: above 0 it is on the near side
function facing(normal: Vec3, at: Vec3, from: Vec3) {
  const x = from[0] - at[0], y = from[1] - at[1], z = from[2] - at[2]
  return (normal[0] * x + normal[1] * y + normal[2] * z) / Math.hypot(x, y, z)
}
// 0 on the far side to 1 on the near side, eased across the rim so a line does not snap bright
const shade = (normal: Vec3, at: Vec3, from: Vec3) => sm(clamp(facing(normal, at, from) / 0.24 + 0.5))

// A line on the globe. Magnified, only what falls inside the globe's own outline is drawn.
function line(a: Vec3, b: Vec3, alpha: number, col = 0) {
  let t0 = 0, t1 = 1
  if (lens.z > 1) {
    const start = project(...a)
    if (!start) return
    // measured in outline-sized units, where the outline is a circle of radius 1
    const x = (start.x - lens.x) / lens.rx, y = (start.y - lens.y) / lens.ry, z = start.z
    const end = project(...b)
    if (!end) return
    const dx = (end.x - lens.x) / lens.rx - x, dy = (end.y - lens.y) / lens.ry - y
    const aa = dx * dx + dy * dy, half = x * dx + y * dy, disc = half * half - aa * (x * x + y * y - 1)
    if (aa === 0 || disc <= 0) return
    t0 = Math.max(0, (-half - Math.sqrt(disc)) / aa)
    t1 = Math.min(1, (-half + Math.sqrt(disc)) / aa)
    if (t0 >= t1) return
    // from shares of the line on screen back to shares of it in the world, where its far half looks shorter
    const world = (t: number) => (t * z) / ((1 - t) * end.z + t * z)
    t0 = world(t0)
    t1 = world(t1)
  }
  L(lerp(a[0], b[0], t0), lerp(a[1], b[1], t0), lerp(a[2], b[2], t0), lerp(a[0], b[0], t1), lerp(a[1], b[1], t1), lerp(a[2], b[2], t1), alpha, col)
}

const n: Vec3 = [0, 0, 0]
const p: Vec3 = [0, 0, 0]
const q0: Vec3 = [0, 0, 0]

function drawRuns(runs: Vec3[][], front: number, back: number) {
  const camera = eye()
  for (const run of runs) {
    turn(run[0], 1, n, q0)
    for (let i = 1; i < run.length; i++) {
      turn(run[i], 1, n, p)
      line(q0, p, lerp(back * (1 - lens.k), front, shade(n, p, camera)))
      q0[0] = p[0]; q0[1] = p[1]; q0[2] = p[2]
    }
  }
}

// The circle where the sphere's edge is, as the camera sees it. The magnifier takes its shape from the same points:
// this camera's shifted lens draws it a little below the sphere's projected centre, and not quite round.
function drawEdge(alpha: number) {
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity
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
    const at = project(x, y, z)
    if (!at) continue
    left = Math.min(left, at.x); right = Math.max(right, at.x); top = Math.min(top, at.y); bottom = Math.max(bottom, at.y)
  }
  lens.x = (left + right) / 2; lens.y = (top + bottom) / 2; lens.rx = (right - left) / 2; lens.ry = (bottom - top) / 2
}

// whether a point in the world lands inside the magnifier
function inside(point: Vec3) {
  const at = project(...point)
  return !!at && Math.hypot((at.x - lens.x) / lens.rx, (at.y - lens.y) / lens.ry) <= 1
}

const angle = (a: Vec3, b: Vec3) => Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1))

// A great-circle arc from a to b as unit directions and their heights: lifted off the surface, or, for a short hop
// seen from straight above (where height does not show), bowed sideways across it.
function arc(a: Vec3, b: Vec3, short: boolean) {
  const omega = angle(a, b)
  const lift = short ? 0 : 0.06 + 0.22 * (omega / Math.PI)
  const side: Vec3 = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const bow = short ? (BOW * omega) / (Math.hypot(...side) || 1) : 0
  return Array.from({ length: ARC_STEPS + 1 }, (_, i) => {
    const s = i / ARC_STEPS
    const wa = omega < 1e-4 ? 1 - s : Math.sin((1 - s) * omega) / Math.sin(omega)
    const wb = omega < 1e-4 ? s : Math.sin(s * omega) / Math.sin(omega)
    const out = bow * Math.sin(Math.PI * s)
    const v: Vec3 = [a[0] * wa + b[0] * wb + side[0] * out, a[1] * wa + b[1] * wb + side[1] * out, a[2] * wa + b[2] * wb + side[2] * out]
    const length = Math.hypot(...v)
    const u: Vec3 = [v[0] / length, v[1] / length, v[2] / length]
    return { u, height: 1 + lift * Math.sin(Math.PI * s) }
  })
}

export interface GlobeScene extends SceneDef { centre: Vec3 }

// when each leg of the journey is flown: a longer hop gets more of the scroll, a short one enough to zoom in and watch
const FIRST = 0.04, LAST = 0.84
function schedule(spots: Vec3[]): [number, number][] {
  const weights = spots.slice(1).map((spot, i) => (angle(spots[i], spot) < NEAR ? 70 * RAD : 30 * RAD + angle(spots[i], spot)))
  const rest = Math.min(0.04, 0.12 / weights.length)
  const sum = (list: number[]) => list.reduce((total, weight) => total + weight, 0)
  const perWeight = (LAST - FIRST - rest * (weights.length - 1)) / sum(weights)
  return weights.map((weight, i) => {
    const from = FIRST + i * rest + sum(weights.slice(0, i)) * perWeight
    return [from, from + weight * perWeight]
  })
}

// Steady through the middle of a leg, eased at both ends. Smoothstep peaks at 1.5 times its average speed, and thin
// lines moving that fast look to stutter.
const RAMP = 0.2
const glide = (k: number) => k < RAMP ? (k * k) / (2 * RAMP * (1 - RAMP))
  : k > 1 - RAMP ? 1 - (1 - k) ** 2 / (2 * RAMP * (1 - RAMP))
  : (k - RAMP / 2) / (1 - RAMP)

const shortWay = (from: number, to: number) => ((to - from + 540) % 360) - 180

export function createOffDuty(journey: Place[]): GlobeScene {
  const spots = journey.map(place => unit(place.lat, place.lon))
  const legs = schedule(spots)
  // places that share a patch of screen: zoom in on them and part their labels
  const near = spots.map((spot, i) => i > 0 && angle(spots[i - 1], spot) < NEAR)
  const arcs = legs.map((_, i) => arc(spots[i], spots[i + 1], near[i + 1]))
  const above = '-180%'
  const tags: Tag[] = journey.map((place, i) => ({
    id: `P${i}`, t: place.name, at: [0, 0, 0] as Vec3,
    ...(near[i + 1] ? { ax: '-100%', ay: '60%' } : near[i] ? { ax: '0%', ay: above } : { ay: above }),
  }))

  // Where the camera looks. It does not ride the arc, which passes near the pole and would spin the globe: latitude
  // and longitude ease on their own, the shorter way round, leaning north on a long hop to keep the arc in sight.
  // A short hop is watched from over its middle, and the camera is there before the flight leaves.
  function viewAt(q: number): View {
    return legs.reduce<View>((view, [from, to], i) => {
      const k = near[i + 1] ? sm(span(q, from, lerp(from, to, DIVE))) : glide(span(q, from, to))
      if (k <= 0) return view
      const a = journey[i], b = journey[i + 1], part = near[i + 1] ? 0.5 : 1
      const end = { lat: lerp(a.lat, b.lat, part), lon: a.lon + shortWay(a.lon, b.lon) * part }
      const lean = near[i + 1] ? 0 : (25 * Math.sin(Math.PI * k) * angle(spots[i], spots[i + 1])) / Math.PI
      return { lat: lerp(view.lat, end.lat, k) + lean, lon: view.lon + shortWay(view.lon, end.lon) * k }
    }, journey[0])
  }

  // How far the magnifier is in: it dives for a short hop and pulls back out for the next long one. Eased as a
  // logarithm, so the zoom looks even from start to finish.
  const magnify = (q: number) => Math.exp(legs.reduce((power, [from, to], i) => {
    const goal = near[i + 1] ? Math.log(clamp(CLOSE_UP / angle(spots[i], spots[i + 1]), 1, MAX_ZOOM)) : 0 // the cap also covers one place twice running
    return lerp(power, goal, sm(span(q, from, lerp(from, to, DIVE))))
  }, 0))

  const closeness = (q: number) => legs.reduce((most, [from, to], i) => (near[i + 1] ? Math.max(most, span(q, from - 0.04, to)) : most), 0)

  function drawArc(i: number, progress: number, t: number) {
    const camera = eye()
    // magnified, an earlier long arc fades back so it does not cut across the short hop
    const strength = near[i + 1] ? 1 : 1 - 0.75 * lens.k
    const path: Vec3[] = []
    const last = Math.ceil(progress * ARC_STEPS)
    for (let k = 0; k <= last; k++) {
      turn(arcs[i][k].u, arcs[i][k].height, n, p)
      path.push([p[0], p[1], p[2]])
      if (k) line(path[k - 1], path[k], strength * lerp(0.15 * (1 - lens.k), 0.95, shade(n, p, camera)), 1)
    }
    if (progress < 1) glint(p[0], p[1], p[2], 3.2)
    // magnified, only an arc that stays on the glass keeps its travelling light
    else if (live && (lens.z === 1 || path.every(inside))) pulse(mkPath(path), (t * 0.16 + i * 0.31) % 1, 0.12)
  }

  return {
    id: 'offduty',
    centre: CENTRE,
    // each place's caption takes over as it is reached, then the three closing lines
    stepAt: [...legs.map(([from, to]) => lerp(from, to, 0.75)), 0.87, 0.91, 0.955],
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
      aim(viewAt(q))
      lens.z = magnify(q)
      lens.k = clamp((lens.z - 1) / 2)
      const camera = eye()
      const grown = 0.4 + 0.6 * span(q, 0, 0.06)
      drawEdge((0.7 + 0.25 * lens.k) * grown) // first: it also sets where the magnifier is
      // it starts wider than the globe, so a lifted arc is not cut off the moment the dive begins
      const wide = lerp(1.4, 1, clamp(lens.k * 3))
      lens.rx *= wide
      lens.ry *= wide
      drawRuns(GRID, 0.26 * grown, 0.07 * grown)
      drawRuns(COASTS, 0.95 * (1 - 0.6 * lens.k) * grown, 0.13 * grown) // magnified, Texas is the shape to read
      if (lens.k > 0) drawRuns(HOME, 0.7 * lens.k * grown, 0)
      // it stands on a stem like every other node on the page
      L(0, 0, 0, 0, CENTRE[1] - R, 0, 0.5)
      ring(0, 0, 0, 1.1, 0.3, 0, 2)

      const done: Record<string, number> = {}
      legs.forEach(([from, to], i) => {
        const progress = sm(span(q, near[i + 1] ? lerp(from, to, FLIGHT) : from, to))
        if (progress > 0) drawArc(i, progress, t)
      })

      spots.forEach((spot, i) => {
        const reached = i === 0 ? span(q, 0.01, 0.05) : span(q, lerp(legs[i - 1][0], legs[i - 1][1], 0.7), legs[i - 1][1])
        done[`P${i}`] = reached
        turn(spot, 1, n, p)
        const seen = facing(n, p, camera) > 0 && (lens.z === 1 || inside(p)) // magnified, a far place is off the glass
        turn(spot, 1.09, n, q0)
        if (seen && reached > 0) {
          L(p[0], p[1], p[2], q0[0], q0[1], q0[2], 1, 1, 0, 1)
          glint(q0[0], q0[1], q0[2], 3)
        }
        turn(spot, 1.15, n, q0)
        tags[i].hidden = !seen || reached <= 0
        tags[i].at[0] = q0[0]; tags[i].at[1] = q0[1]; tags[i].at[2] = q0[2]
      })
      return done
    },
  }
}

export default createOffDuty(JOURNEY)
