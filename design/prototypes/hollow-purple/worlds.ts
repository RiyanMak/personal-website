// Preview only. What the layers hold: the site's stop drawings through its own kit, and its display type painted as
// part of the picture, so the shader can bend it with the lines.
import { CanvasTexture, DoubleSide, LinearFilter, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three'
import { CARDS, STOPS, type StopId } from '../../../lib/schematic/content'
import { clamp, dot, flush } from '../../../lib/schematic/kit'
import { poseCamera, type View } from '../../../lib/schematic/stop-runtime'
import type { SceneDef } from '../../../lib/schematic/stops/types'
import type { Layer, Words } from './stage'

interface Face { size: number; weight: number; stretch: CanvasFontStretch; tracking: number; leading: number }
interface Style { wrap?: number; outline?: number; alpha?: number }

const FAMILY = 'Archivo, "Helvetica Neue", Arial, sans-serif'
const PAD = 6 // room round the type for its soft edge and for strokes that pass the line box
const LABEL: Face = { size: 11, weight: 500, stretch: 'semi-condensed', tracking: 0.06, leading: 1.3 }
/** The page's side margin, as app/schematic.css sets --gl. */
const gutter = (W: number) => clamp(W * 0.034, 18, 48)

function setFace(g: CanvasRenderingContext2D, face: Face) {
  g.font = `${face.weight} ${face.size}px ${FAMILY}`
  g.font = `${face.weight} ${face.stretch} ${face.size}px ${FAMILY}` // the width, where the canvas reads it from here
  if ('fontStretch' in g) g.fontStretch = face.stretch
  if ('letterSpacing' in g) g.letterSpacing = `${face.tracking * face.size}px`
}

function wrap(g: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = []
  for (const word of text.split(' ')) {
    const last = lines.at(-1)
    if (last !== undefined && g.measureText(`${last} ${word}`).width <= width) lines[lines.length - 1] = `${last} ${word}`
    else lines.push(word)
  }
  return lines
}

/** Paints text as a piece of a layer. `wrap` is a measure in characters; `outline` strokes the letters at that width. */
function write(text: string, face: Face, dpr: number, style: Style = {}): Words {
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d')!
  setFace(g, face)
  const lines = style.wrap ? wrap(g, text, style.wrap * g.measureText('0').width) : text.split('\n')
  const step = face.size * face.leading
  const w = Math.ceil(Math.max(...lines.map(line => g.measureText(line).width))) + PAD * 2, h = Math.ceil(step * lines.length) + PAD * 2
  const scale = Math.min(dpr, 4096 / w) // the widest word on a wide screen would pass what a graphics card holds
  canvas.width = Math.ceil(w * scale)
  canvas.height = Math.ceil(h * scale)
  g.scale(scale, scale)
  g.fillRect(0, 0, w, h)
  setFace(g, face) // resizing the canvas forgot it
  g.fillStyle = g.strokeStyle = '#fff'
  g.lineWidth = style.outline ?? 1
  g.lineJoin = 'round'
  // each line sits in its line box as CSS would set it
  const box = g.measureText('H'), first = PAD + (step - box.fontBoundingBoxAscent - box.fontBoundingBoxDescent) / 2 + box.fontBoundingBoxAscent
  lines.forEach((line, i) => (style.outline ? g.strokeText(line, PAD, first + step * i) : g.fillText(line, PAD, first + step * i)))
  const map = new CanvasTexture(canvas)
  map.flipY = false // the layer counts y downwards
  map.generateMipmaps = false
  map.minFilter = LinearFilter
  // red is the layer's line colour (see stage.ts); the canvas is only how much of it
  const material = new MeshBasicMaterial({ alphaMap: map, color: 0xff0000, opacity: style.alpha ?? 1, transparent: true, depthTest: false, depthWrite: false, side: DoubleSide })
  const mesh = new Mesh(new PlaneGeometry(w, h), material)
  mesh.renderOrder = 1 // over the lines, as the page's text is
  return { mesh, w, h }
}

/** Puts the top left of the words' first line box at (x, y). */
function put(words: Words, x: number, y: number) {
  words.mesh.position.set(x - PAD + words.w / 2, y - PAD + words.h / 2, 0)
}

/** One stop's scene, as the site's stop runtime draws it: the camera, the floor dots, then the scene itself. */
export function drawStop(layer: Layer, def: SceneDef, q: number, t: number, view: View, shift = 0) {
  poseCamera(def, q, view, t, shift)
  const [x0, x1, z0, z1] = def.floor, spacing = view.phone ? 1.6 : 0.8
  for (let x = x0; x <= x1; x += spacing) for (let z = z0; z <= z1; z += spacing) dot(x, 0, z, 0.5)
  def.draw(q, t)
  flush(1, layer.lines)
}

/** A stop's name and summary, set as `.sys h2` and `.lede` are. Returns how to ride them up or down with their section. */
export function title(layer: Layer, id: StopId, { W, H }: View, dpr: number) {
  const copy = STOPS.find(stop => stop.id === id)!
  const size = clamp(Math.min(W * 0.074, H * 0.15), 42, 132)
  const name = layer.add(write(copy.name.toUpperCase(), { size, weight: 500, stretch: 'semi-expanded', tracking: -0.035, leading: 0.9 }, dpr))
  const lede = layer.add(write(copy.lede, { size: clamp(W * 0.0175, 17, 26), weight: 400, stretch: 'normal', tracking: -0.012, leading: 1.3 }, dpr, { wrap: 25 }))
  const x = Math.round(gutter(W)), top = Math.round(clamp(H * 0.12, 78, 124)), below = Math.round(size * 0.9 + clamp(H * 0.02, 12, 20))
  return (shift: number) => {
    name.mesh.visible = lede.mesh.visible = Math.abs(shift) < H * 1.2
    put(name, x, top + shift)
    put(lede, x, top + below + shift)
  }
}

/** The contact block, set as `.contact h2` is. Its email is left out of the preview. */
export function sheet(layer: Layer, { W, H, phone }: View, dpr: number) {
  const size = clamp(Math.min(W * (phone ? 0.132 : 0.134), H * 0.24), 36, 250)
  const head = layer.add(write('REACH\nRIYAN', { size, weight: 500, stretch: 'expanded', tracking: -0.035, leading: 0.86 }, dpr))
  const note = layer.add(write('EMAIL HIDDEN IN THIS PREVIEW', LABEL, dpr))
  put(head, Math.round(gutter(W)), Math.round(clamp(H * 0.15, 84, 170)))
  put(note, Math.round(gutter(W)), Math.round(H - clamp(H * 0.07, 36, 80) - 14))
}

/** A wall of the cards' titles, set as `.awards-word` is, tall enough to scroll `travel` pixels. Returns how to draw it at a scroll position. */
export function wall(layer: Layer, { W, H }: View, dpr: number, travel: number) {
  const size = Math.min(W * 0.15, H * 0.3), step = Math.round(size * 0.94)
  const face: Face = { size, weight: 800, stretch: 'expanded', tracking: -0.02, leading: 1 }
  const faces = CARDS.map((card, i) => write(card.title.toUpperCase(), face, dpr, i === 1 ? { alpha: 0.92 } : { outline: 1.25, alpha: 0.6 }))
  const starts = [-0.03, -0.3, 0.04, -0.16] // where each word begins, in screen widths, so the rows do not line up
  // rows past the first four are the same four pieces again
  const rows = Array.from({ length: Math.ceil((travel + H) / step) + 1 }, (_, i) => {
    const piece = faces[i % faces.length]
    return layer.add(i < faces.length ? piece : { ...piece, mesh: piece.mesh.clone() })
  })
  return (y: number) => rows.forEach((row, i) => {
    const top = i * step - y
    row.mesh.visible = top > -step * 1.5 && top < H + step
    if (!row.mesh.visible) return
    put(row, gutter(W) + starts[i % starts.length] * W + (i % 2 ? 1 : -1) * y * 0.05, top)
    layer.lines.segment(0, top + step, W, top + step, 0, false, false, 0.2)
  })
}
