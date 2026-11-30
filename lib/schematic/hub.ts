// The landing model: one core and seven stops. The card backs are this model seen from above.

import { $$, place } from './dom'
import { L, Ls, RAD, TAU, clamp, dot, eInOut, far, focus, glint2, lerp, line2, live, project, ring, torch } from './kit'

export const HUB_R = 3.7
export const HUB_D = 26
const HH = 0.9, CORE = 1.7, AZ1 = 36 * RAD

const NODES = Array.from({ length: 7 }, (_, i) => {
  const a = -Math.PI / 2 + (i / 7) * TAU
  return { x: Math.cos(a) * HUB_R, z: Math.sin(a) * HUB_R }
})

const RINGS = [[1.5, 0.75], [1.85, 0.55], [HUB_R, 0.95], [5, 0.7], [6.6, 0.55], [8.6, 0.45], [11, 0.4]] as const

// The letter R on the floor, set to read upright when the camera ends its dive looking straight down.
const LETTER = (() => {
  const bowl: [number, number][] = [[-0.3, -0.62], [-0.3, 0.62], [0.08, 0.62]]
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI / 2 - (i / 8) * Math.PI
    bowl.push([0.08 + Math.cos(a) * 0.3, 0.32 + Math.sin(a) * 0.3])
  }
  bowl.push([-0.3, 0.02])
  const leg: [number, number][] = [[0.02, 0.02], [0.4, -0.62]]
  const turn = ([x, y]: [number, number]) => [Math.cos(AZ1) * x - Math.sin(AZ1) * y, -Math.sin(AZ1) * x - Math.cos(AZ1) * y]
  return [bowl.map(turn), leg.map(turn)]
})()

function floorDots(step: number) {
  const out: number[] = []
  const n = Math.round(13.6 / step)
  for (let i = -n; i <= n; i++)
    for (let j = -n; j <= n; j++) {
      const x = i * step, z = j * step, r = Math.hypot(x, z)
      if (r > 4.3 && r < 13.4) out.push(x, z)
    }
  return out
}

export function createHub() {
  const tags = $$('#hub-tags li')
  const marks = $$('.dial span')
  const labels = tags.map(() => ({ ex: 0, ey: 0, side: 1, sx: 0, sy: 0 }))
  let dots = floorDots(0.8)

  function drawFrame(grow: number) {
    for (let i = 0; i < dots.length; i += 2) dot(dots[i], 0, dots[i + 1], 0.7 * grow)
    for (const s of [-1, 1]) { Ls(s * 4.3, 0, 0, s * 12.5, 0, 0, 0.4 * grow); Ls(0, 0, s * 4.3, 0, 0, s * 12.5, 0.4 * grow) }
    RINGS.forEach(([r, a], i) => ring(0, 0, 0, r, a, 0, 1, grow * 1.9 - i * 0.13))
    for (let i = 0; i < 28; i++) {
      if (grow * 1.4 < i / 28) break
      const c = Math.cos((i / 28) * TAU), s = Math.sin((i / 28) * TAU), r2 = i % 2 ? 2.4 : 2.75
      L(c * 2.1, 0, s * 2.1, c * r2, 0, s * r2, 0.6)
    }
    for (let i = 0; i < 72; i++) {
      if (grow * 1.2 < i / 72) break
      const a = (i / 72) * TAU, r2 = i % 6 ? 5.13 : 5.34
      L(Math.cos(a) * 5, 0, Math.sin(a) * 5, Math.cos(a) * r2, 0, Math.sin(a) * r2, 0.6)
    }
    for (const part of LETTER) for (let i = 1; i < part.length; i++) L(part[i - 1][0], 0, part[i - 1][1], part[i][0], 0, part[i][1], 0.75 * grow)
    for (let k = 0; k < 4; k++) { // the four capability cards, standing on the inner ring
      const a = (45 + k * 90) * RAD, cx = Math.cos(a) * 1.85, cz = Math.sin(a) * 1.85, tx = -Math.sin(a) * 0.2, tz = Math.cos(a) * 0.2, h = 0.56 * grow
      L(cx - tx, 0, cz - tz, cx + tx, 0, cz + tz, 0.85); L(cx - tx, h, cz - tz, cx + tx, h, cz + tz, 0.85)
      L(cx - tx, 0, cz - tz, cx - tx, h, cz - tz, 0.85); L(cx + tx, 0, cz + tz, cx + tx, h, cz + tz, 0.85)
    }
  }

  function drawNodes(grow: number, t: number, hot: number) {
    const sp = clamp(grow * 2 - 0.6)
    L(0, 0, 0, 0, CORE * grow, 0, 0.9)
    ring(0, CORE * grow, 0, 0.34, 1, 1, 3, 1, 1)
    ring(0, CORE * grow, 0, 0.13, 1, 1, 6)
    NODES.forEach((n, i) => {
      const ph = (t / 5.6 + i / 7) % 1, on = (ph > 0.26 && ph < 0.46 && sp >= 1) || i === hot
      ring(n.x, 0, n.z, 0.55, 0.85, 0, 2, grow * 2 - 0.5)
      L(n.x, 0, n.z, n.x, HH * sp, n.z, 0.8)
      if (sp > 0.98) { ring(n.x, HH, n.z, 0.2, 1, on ? 1 : 0, 4, 1, on ? 1 : 0); ring(n.x, HH, n.z, 0.06, 1, on ? 1 : 0, 8) }
      Ls(0, CORE * grow, 0, lerp(0, n.x, sp), lerp(CORE * grow, HH, sp), lerp(0, n.z, sp), 0.5)
      if (!live || sp < 1) return
      // the core hands work out to each stop and takes it back
      const k = ph < 0.26 ? ph / 0.26 : ph < 0.46 ? 1 : ph < 0.72 ? 1 - (ph - 0.46) / 0.26 : -1
      if (k <= 0 || k >= 1) return
      const e = eInOut(k), x = n.x * e, y = lerp(CORE, HH, e), z = n.z * e, e2 = clamp(e + (ph < 0.3 ? -0.09 : 0.09))
      L(x, y, z, n.x * e2, lerp(CORE, HH, e2), n.z * e2, 0.9, 1, 0, 1)
      const at = project(x, y, z)
      if (at) glint2(at.x, at.y, clamp((2.4 * focus()) / at.z, 1.5, 4.2))
    })
  }

  // Labels sit on leader lines, pushed outward from the core.
  function drawLabels(opacity: number, hot: number) {
    const core = opacity > 0.01 ? project(0, HH, 0) : null
    if (!core) return
    const ox = core.x, oy = core.y
    NODES.forEach((n, i) => {
      const at = project(n.x, HH, n.z)
      if (!at) return
      let dx = at.x - ox, dy = at.y - oy
      const d = Math.hypot(dx, dy) || 1
      dx /= d; dy /= d
      const o = labels[i]
      o.sx = at.x; o.sy = at.y; o.side = dx >= 0 ? 1 : -1
      o.ex = at.x + dx * 20 + o.side * 4; o.ey = at.y + dy * 22
    })
    for (const side of [-1, 1]) { // keep labels on one side from stacking on each other
      const column = labels.filter(o => o.side === side).sort((a, b) => a.ey - b.ey)
      for (let i = 1; i < column.length; i++) if (column[i].ey - column[i - 1].ey < 15) column[i].ey = column[i - 1].ey + 15
    }
    labels.forEach((o, i) => {
      line2(o.sx, o.sy, o.ex, o.ey, 0.55 * opacity)
      line2(o.ex, o.ey, o.ex + o.side * 14, o.ey, 0.55 * opacity)
      place(tags[i], o.ex + o.side * 20, o.ey, o.side < 0 ? '-100%' : '0')
      tags[i].classList.toggle('on', i === hot)
    })
  }

  return {
    /** Fewer floor points on phones. */
    setPhone(phone: boolean) { dots = floorDots(phone ? 1.6 : 0.8) },
    /** The stop under the pointer's light, or -1. */
    pick() {
      let best = 1.7, hot = -1
      if (torch.on) NODES.forEach((n, i) => {
        const d = Math.hypot(n.x - torch.x, n.z - torch.z)
        if (d < best) { best = d; hot = i }
      })
      return hot
    },
    draw(grow: number, t: number, labelOpacity: number, hot: number) {
      drawFrame(grow)
      drawNodes(grow, t, hot)
      drawLabels(labelOpacity, hot)
    },
    /** Degrees around the protractor ring. */
    dial(alpha: number) {
      marks.forEach((mark, i) => {
        const at = alpha > 0 ? project(Math.cos(i * 90 * RAD) * 5.85, 0, Math.sin(i * 90 * RAD) * 5.85) : null
        const shown = at !== null && at.z < far()
        mark.style.opacity = shown ? (0.6 * alpha).toFixed(2) : '0'
        if (shown) place(mark, at.x, at.y, '-50%')
      })
    },
  }
}
