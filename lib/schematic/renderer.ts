// Receives the kit's 2D primitives each frame and draws them on the graphics card with three.js.
// Everything (lines, floor dots, sparks) is one instanced quad with its own colour and opacity, drawn in one call in
// the order it arrives, so it paints over what is underneath exactly as the prototype's canvas did.
// Coordinates are CSS pixels with y down. The buffer is preallocated and rewritten every frame.

import {
  BufferAttribute, Color, DoubleSide, DynamicDrawUsage, Group, InstancedBufferGeometry, InstancedInterleavedBuffer,
  InterleavedBufferAttribute, Mesh, ShaderMaterial,
} from 'three'
import type { Sink } from './kit'
import { ERASER, createEraser } from './eraser'

export type Rgb = [number, number, number]

/** Primitives per frame. A busy frame (two stops and the joins) uses under 6,000. */
export const CAPACITY = 16384
const WIDTHS = [0.8, 1.15, 1.7, 2.5]
const LINE = 0, SQUARE = 1, DISC = 2
const STRIDE = 11 // ends x1 y1 x2 y2 · rgba · half width or radius, kind, dashed

export interface Primitive { ends: number[]; rgba: number[]; form: number[] }

export interface Renderer extends Sink {
  group: Group
  background: Color
  begin(line: Rgb, accent: Rgb): void
  end(): void
  resize(w: number, h: number): void
  /** The purple cursor at (x, y): from now on, what arrives under it is erased. Strength 0 switches it off. */
  setLens(x: number, y: number, strength: number): void
  stats(): { count: number; dropped: number }
  primitive(index: number): Primitive
  dispose(): void
}

const vertexShader = /* glsl */ `
  attribute vec4 ends;
  attribute vec4 rgba;
  attribute vec3 form;
  varying vec4 vColor;
  varying vec2 vLocal;
  varying vec3 vForm;
  varying float vLength;

  void main() {
    float pad = 1.0; // room for the antialiased edge
    vec2 p;
    vLength = 0.0;
    if (form.y < 0.5) {
      vec2 d = ends.zw - ends.xy;
      float len = length(d);
      vec2 dir = len > 0.0 ? d / len : vec2(1.0, 0.0);
      float along = position.x * (len + 2.0 * pad) - pad;
      float across = position.y * (form.x + pad);
      p = ends.xy + dir * along + vec2(-dir.y, dir.x) * across;
      vLocal = vec2(along, across);
      vLength = len;
    } else {
      vLocal = vec2(position.x * 2.0 - 1.0, position.y) * (form.x + pad);
      p = ends.xy + vLocal;
    }
    vColor = rgba;
    vForm = form;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 0.0, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  varying vec4 vColor;
  varying vec2 vLocal;
  varying vec3 vForm;
  varying float vLength;

  // how much of a device pixel lies inside an edge that is "inside" pixels away
  float edge(float inside, float pixel) { return clamp(inside / pixel + 0.5, 0.0, 1.0); }

  void main() {
    float pixel = max(fwidth(vLocal.y), 1e-4);
    float cover;
    if (vForm.y < 0.5) {
      // flat ends, and 3 on 5 off when dashed, as the canvas drew them
      cover = edge(vForm.x - abs(vLocal.y), pixel) * edge(min(vLocal.x, vLength - vLocal.x), pixel);
      if (vForm.z > 0.5 && mod(vLocal.x, 8.0) > 3.0) cover = 0.0;
    } else if (vForm.y < 1.5) {
      cover = edge(vForm.x - abs(vLocal.x), pixel) * edge(vForm.x - abs(vLocal.y), pixel);
    } else {
      cover = edge(vForm.x - length(vLocal), pixel);
    }
    if (cover <= 0.0) discard;
    gl_FragColor = vec4(vColor.rgb, vColor.a * cover);
  }
`

export function createRenderer(): Renderer {
  const data = new Float32Array(CAPACITY * STRIDE)
  const buffer = new InstancedInterleavedBuffer(data, STRIDE, 1).setUsage(DynamicDrawUsage)
  const geometry = new InstancedBufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3))
  geometry.setIndex([0, 1, 2, 0, 2, 3])
  geometry.setAttribute('ends', new InterleavedBufferAttribute(buffer, 4, 0))
  geometry.setAttribute('rgba', new InterleavedBufferAttribute(buffer, 4, 4))
  geometry.setAttribute('form', new InterleavedBufferAttribute(buffer, 3, 8))
  geometry.instanceCount = 0
  const material = new ShaderMaterial({ vertexShader, fragmentShader, transparent: true, depthTest: false, depthWrite: false, side: DoubleSide })
  const mesh = new Mesh(geometry, material)
  mesh.frustumCulled = false
  const group = new Group()
  group.add(mesh)

  const background = new Color(0, 0, 0)
  let line: Rgb = [255, 255, 255]
  let accent: Rgb = [255, 255, 255]
  let count = 0
  let dropped = 0

  function put(x1: number, y1: number, x2: number, y2: number, rgb: Rgb, alpha: number, size: number, kind: number, dashed: number) {
    if (count >= CAPACITY) { dropped++; return }
    const o = count * STRIDE
    data[o] = x1; data[o + 1] = y1; data[o + 2] = x2; data[o + 3] = y2
    data[o + 4] = rgb[0] / 255; data[o + 5] = rgb[1] / 255; data[o + 6] = rgb[2] / 255; data[o + 7] = alpha
    data[o + 8] = size; data[o + 9] = kind; data[o + 10] = dashed
    count++
  }

  const eraser = createEraser()
  const PURPLE: Rgb = [162, 77, 255] // the cursor stays purple whatever colour the page loaded in
  let last = 0, time = 0

  function point(x: number, y: number, rgb: Rgb, alpha: number, size: number, kind: number) {
    if (eraser.clearance(x, y) >= 0) put(x, y, x, y, rgb, alpha, size, kind, 0)
  }

  // the orb, one turning arc and three motes
  function cursor() {
    const { x, y, k } = eraser.pointer
    if (k <= 0.01) return
    put(x, y, x, y, PURPLE, k, 4.5 * k, DISC, 0)
    for (let i = 0; i < 20; i++) {
      const a = time * 3 + (Math.PI * 1.3 * i) / 20, b = time * 3 + (Math.PI * 1.3 * (i + 1)) / 20
      put(x + Math.cos(a) * 13, y + Math.sin(a) * 13, x + Math.cos(b) * 13, y + Math.sin(b) * 13, PURPLE, 0.55 * k, WIDTHS[1] / 2, LINE, 0)
    }
    for (let j = 0; j < 3; j++) {
      const a = time * (1.6 + j * 0.4) + j * 2.1, px = x + Math.cos(a) * 20, py = y + Math.sin(a) * 20
      put(px, py, px, py, PURPLE, 0.8 * k, 1.2, DISC, 0)
    }
  }

  return {
    group,
    background,
    begin(nextLine, nextAccent) {
      line = nextLine
      accent = nextAccent
      count = 0
      dropped = 0
      const now = performance.now() / 1000
      const dt = last ? Math.min(0.05, now - last) : 0
      last = now
      time += dt
      eraser.step(dt)
    },
    segment(x1, y1, x2, y2, widthIndex, dashed, isAccent, alpha) {
      const rgb = isAccent ? accent : line, half = WIDTHS[widthIndex] / 2, dash = dashed ? 1 : 0
      if (!eraser.near(x1, y1, x2, y2)) {
        put(x1, y1, x2, y2, rgb, alpha, half, LINE, dash)
        return
      }
      const length = Math.hypot(x2 - x1, y2 - y1) || 1
      // a dashed line is cut only between its 8 px cycles, because the shader restarts the pattern on every piece
      const step = dashed ? 8 * Math.max(1, Math.ceil(length / 960)) : Math.max(6, length / 120)
      const n = Math.max(1, Math.ceil(length / step - 1e-6))
      for (let i = 0; i < n; i++) {
        const from = (i * step) / length, to = Math.min(1, ((i + 1) * step) / length)
        const ax = x1 + (x2 - x1) * from, ay = y1 + (y2 - y1) * from, bx = x1 + (x2 - x1) * to, by = y1 + (y2 - y1) * to
        const gap = eraser.clearance((ax + bx) / 2, (ay + by) / 2)
        if (gap < 0) continue
        const torn = gap < ERASER.edge // the torn edge glows purple
        put(ax, ay, bx, by, torn ? PURPLE : rgb, torn ? Math.max(alpha, 0.6) : alpha, half, LINE, dash)
      }
    },
    dot(x, y, size, alpha) { point(x, y, line, alpha, size / 2, SQUARE) },
    glint(x, y, radius, alpha) { point(x, y, accent, alpha, radius, DISC) },
    setLens(x, y, strength) { eraser.move(x, y, strength) },
    end() {
      cursor()
      geometry.instanceCount = count
      mesh.visible = count > 0
      buffer.clearUpdateRanges()
      if (!count) return
      buffer.addUpdateRange(0, count * STRIDE)
      buffer.needsUpdate = true
    },
    resize(w, h) {
      group.position.set(-w / 2, h / 2, 0)
      group.scale.set(1, -1, 1)
    },
    stats: () => ({ count, dropped }),
    primitive(index) {
      const values = Array.from(data.subarray(index * STRIDE, (index + 1) * STRIDE))
      return { ends: values.slice(0, 4), rgba: values.slice(4, 8), form: values.slice(8, 11) }
    },
    dispose() {
      geometry.dispose()
      material.dispose()
    },
  }
}
