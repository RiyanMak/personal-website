// Draws one avatar on a canvas, turned by yaw and pitch, with no perspective: the balls behind the body, the body's
// sides, its near face, then the balls in front. Ported from the capsule-shop-liquid prototype (in git history).
import { SIZE, cellKey, type Block, type Model } from './avatars'

const VIEW = 24 // cells of the grid the canvas shows, with a cell of floor under the feet: the empty rim is cropped
const DEPTH = 4 // how thick a body is, in cells
const ROUND = 0.5 // corner radius, in cells
const SWEEP = 16 // slices that make up the sides
const TURN = Math.PI * 2

interface Shape extends Block {
  /** On the outline, so it shows in the sides. */
  edge: boolean
  /** Corner radii of a cell: top left, top right, bottom right, bottom left. */
  radii?: number[]
  /** A curved fill for an inside corner: the corner's x and y, and which way its two sides run. */
  fillet?: readonly [number, number, number, number]
}

/** `size` is the canvas's width and height in its own pixels. Angles are in radians. */
export function paint(ctx: CanvasRenderingContext2D, size: number, { cells, loose, w }: Model, yaw: number, pitch: number) {
  const sinY = Math.sin(yaw), cosY = Math.cos(yaw), sinP = Math.sin(pitch), cosP = Math.cos(pitch)
  const unit = size / VIEW, mid = size / 2, half = SIZE / 2, level = SIZE - VIEW / 2 + 1
  const fore = (x: number, z: number) => z * cosY - (x - half) * sinY
  const at = (x: number, y: number, z: number) => [mid + ((x - half) * cosY + z * sinY) * unit, mid + ((y - level) * cosP - fore(x, z) * sinP) * unit]
  const near = (b: Block) => (b.y + 0.5 - level) * sinP + fore(b.x + 0.5, b.z) * cosP
  // the canvas itself turns any CSS colour into #rrggbb, which is then darkened
  const tint = (colour: string, k: number) => {
    ctx.fillStyle = colour
    const n = parseInt(String(ctx.fillStyle).slice(1), 16)
    return `rgb(${((n >> 16) * k) | 0}, ${(((n >> 8) & 255) * k) | 0}, ${((n & 255) * k) | 0})`
  }
  const toward = cosY > 0 ? 1 : -1, has = (x: number, y: number) => cells.has(cellKey(x, y))

  // The body is one smooth shape, not blocks: outside corners of the outline are rounded, inside corners filled with a curve.
  const shapes: Shape[] = []
  for (const cell of cells.values()) {
    const { x, y } = cell, l = !has(x - 1, y), r = !has(x + 1, y), u = !has(x, y - 1), d = !has(x, y + 1)
    const outline = { ...cell, edge: l || r || u || d, radii: [u && l ? ROUND : 0, u && r ? ROUND : 0, d && r ? ROUND : 0, d && l ? ROUND : 0] }
    if (cell.eye) {
      // an eye is a rounded pill, sitting on a patch of its neighbour's colour
      const eye = (dy: number) => cells.get(cellKey(x, y + dy))?.eye, top = eye(-1) ? 0 : ROUND, foot = eye(1) ? 0 : ROUND
      shapes.push({ ...outline, colour: cells.get(cellKey(x - 1, y))?.colour ?? cell.colour }, { ...cell, edge: false, radii: [top, top, foot, foot] })
    } else shapes.push(outline)
    for (const sy of [-1, 1]) for (const sx of [-1, 1]) if (!has(x, y - sy) && has(x + sx, y - sy)) shapes.push({ ...cell, edge: true, fillet: [x + (sx > 0 ? 1 : 0), y + (sy > 0 ? 0 : 1), sx, sy] })
  }

  // One slice of that shape at depth z and brightness k. The canvas transform does the projection, so shapes are drawn in grid units.
  const slice = (z: number, k: number, edgesOnly: boolean) => {
    ctx.setTransform(cosY * unit, sinY * sinP * unit, 0, cosP * unit, mid + (z * sinY - half * cosY) * unit, mid - (level * cosP + (z * cosY + half * sinY) * sinP) * unit)
    ctx.lineWidth = 1.2 / unit
    for (const shape of shapes) {
      if (edgesOnly && !shape.edge) continue
      const colour = k === 1 ? shape.colour : tint(shape.colour, k)
      ctx.beginPath()
      if (shape.fillet) {
        const [cx, cy, sx, sy] = shape.fillet
        ctx.moveTo(cx, cy)
        ctx.lineTo(cx - sx * ROUND, cy)
        ctx.arc(cx - sx * ROUND, cy - sy * ROUND, ROUND, (sy * Math.PI) / 2, sx > 0 ? 0 : Math.PI, sx * sy > 0)
        ctx.closePath()
      } else ctx.roundRect(shape.x, shape.y, 1, 1, shape.radii)
      ctx.globalAlpha = shape.alpha
      ctx.fillStyle = colour
      ctx.fill()
      if (shape.alpha === 1) { ctx.strokeStyle = colour; ctx.stroke() } // the stroke closes the hairline gaps between neighbours
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0)
  }
  const ball = (b: Block) => {
    const [px, py] = at(b.x + 0.5, b.y + 0.5, b.z), radius = 0.58 * unit
    ctx.globalAlpha = b.alpha
    ctx.fillStyle = tint(b.colour, 0.6)
    ctx.beginPath(); ctx.arc(px, py, radius, 0, TURN); ctx.fill()
    ctx.fillStyle = b.colour
    ctx.beginPath(); ctx.arc(px - radius * 0.16, py - radius * 0.16, radius * 0.78, 0, TURN); ctx.fill()
  }
  const balls = [...loose].sort((a, b) => near(a) - near(b))

  ctx.clearRect(0, 0, size, size)
  ctx.lineJoin = 'round'
  // a shadow on the floor, which stays put when the avatar hops
  const [gx, gy] = at(half, SIZE - 1.7, 0)
  ctx.globalAlpha = 0.3
  ctx.fillStyle = '#000'
  ctx.beginPath(); ctx.ellipse(gx, gy, w * 0.45 * unit, Math.max(0.5, Math.abs(sinP) * 3) * unit, 0, 0, TURN); ctx.fill()
  balls.filter(b => b.z * toward < 0).forEach(ball)
  // the sides are the outline swept from the far face to the near one, lighter as it comes forward; then the near face itself
  for (let k = 0; k < SWEEP; k++) slice(toward * DEPTH * (k / SWEEP - 0.5), 0.46 + (0.3 * k) / SWEEP, true)
  slice((toward * DEPTH) / 2, toward > 0 ? 1 : 0.5, false)
  balls.filter(b => b.z * toward >= 0).forEach(ball)
  ctx.globalAlpha = 1
}
