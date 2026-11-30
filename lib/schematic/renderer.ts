// Receives the kit's 2D primitives each frame and draws them on the graphics card with three.js.
// Coordinates are CSS pixels with y down. Blending is additive and alpha is folded into colour, which on the page's dark
// backgrounds matches the prototype's canvas drawing. Buffers are preallocated and rewritten every frame.

import {
  AdditiveBlending, CircleGeometry, Color, DoubleSide, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedInterleavedBuffer,
  InstancedMesh, InterleavedBufferAttribute, MeshBasicMaterial, PlaneGeometry, type BufferGeometry,
} from 'three'
import { LineMaterial } from 'three/addons/lines/LineMaterial.js'
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js'
import type { Sink } from './kit'

export type Rgb = [number, number, number]

export const SEGMENT_CAPACITY = 4096 // per width and dash batch. A full stop uses under 1,500.
const DOT_CAPACITY = 4096
const GLINT_CAPACITY = 512
const WIDTHS = [0.8, 1.15, 1.7, 2.5]
const DASH = { size: 3, gap: 5 }

export interface Batch { positions: Float32Array; colors: Float32Array; count: number }

export interface Renderer extends Sink {
  group: Group
  background: Color
  begin(line: Rgb, accent: Rgb): void
  end(): void
  resize(w: number, h: number): void
  stats(): { segments: number; dropped: number }
  batch(widthIndex: number, dashed: boolean): Batch
  dispose(): void
}

const additive = { transparent: true, blending: AdditiveBlending, depthTest: false, depthWrite: false, side: DoubleSide } as const

function instanced(data: Float32Array, stride: number) {
  return new InstancedInterleavedBuffer(data, stride, 1).setUsage(DynamicDrawUsage)
}

function lineBatch(width: number, dashed: boolean) {
  const positions = new Float32Array(SEGMENT_CAPACITY * 6)
  const colors = new Float32Array(SEGMENT_CAPACITY * 6)
  const distances = new Float32Array(SEGMENT_CAPACITY * 2)
  const pos = instanced(positions, 6), col = instanced(colors, 6), dist = instanced(distances, 2)
  const geometry = new LineSegmentsGeometry()
  geometry.setAttribute('instanceStart', new InterleavedBufferAttribute(pos, 3, 0))
  geometry.setAttribute('instanceEnd', new InterleavedBufferAttribute(pos, 3, 3))
  geometry.setAttribute('instanceColorStart', new InterleavedBufferAttribute(col, 3, 0))
  geometry.setAttribute('instanceColorEnd', new InterleavedBufferAttribute(col, 3, 3))
  geometry.setAttribute('instanceDistanceStart', new InterleavedBufferAttribute(dist, 1, 0))
  geometry.setAttribute('instanceDistanceEnd', new InterleavedBufferAttribute(dist, 1, 1))
  const material = new LineMaterial({ linewidth: width, vertexColors: true, dashed, dashSize: DASH.size, gapSize: DASH.gap, ...additive })
  const mesh = new LineSegments2(geometry, material)
  mesh.frustumCulled = false
  return { mesh, geometry, material, positions, colors, distances, buffers: [pos, col, dist], count: 0 }
}

function spriteBatch(shape: BufferGeometry, capacity: number) {
  const material = new MeshBasicMaterial({ ...additive })
  const mesh = new InstancedMesh(shape, material, capacity)
  mesh.instanceMatrix.setUsage(DynamicDrawUsage)
  mesh.instanceColor = new InstancedBufferAttribute(new Float32Array(capacity * 3), 3).setUsage(DynamicDrawUsage)
  mesh.frustumCulled = false
  mesh.count = 0
  return { mesh, material, shape, capacity, count: 0 }
}

type Sprites = ReturnType<typeof spriteBatch>

function put(sprites: Sprites, x: number, y: number, scale: number, rgb: Rgb, alpha: number) {
  const i = sprites.count
  if (i >= sprites.capacity) return false
  const m = sprites.mesh.instanceMatrix.array, o = i * 16
  m.fill(0, o, o + 16)
  m[o] = scale; m[o + 5] = scale; m[o + 10] = 1; m[o + 12] = x; m[o + 13] = y; m[o + 15] = 1
  const c = sprites.mesh.instanceColor!.array, k = (alpha / 255)
  c[i * 3] = rgb[0] * k; c[i * 3 + 1] = rgb[1] * k; c[i * 3 + 2] = rgb[2] * k
  sprites.count = i + 1
  return true
}

// Upload only the part of a buffer this frame filled.
function upload(attribute: { clearUpdateRanges(): void; addUpdateRange(start: number, count: number): void; needsUpdate: boolean }, length: number) {
  attribute.clearUpdateRanges()
  if (!length) return
  attribute.addUpdateRange(0, length)
  attribute.needsUpdate = true
}

export function createRenderer(): Renderer {
  const lines = [false, true].flatMap(dashed => WIDTHS.map(width => lineBatch(width, dashed)))
  const lineAt = (widthIndex: number, dashed: boolean) => lines[(dashed ? WIDTHS.length : 0) + widthIndex]
  const dots = spriteBatch(new PlaneGeometry(1, 1), DOT_CAPACITY)
  const glintSprites = spriteBatch(new CircleGeometry(1, 16), GLINT_CAPACITY)
  const group = new Group()
  group.add(...lines.map(l => l.mesh), dots.mesh, glintSprites.mesh)
  const background = new Color(0, 0, 0)
  let line: Rgb = [255, 255, 255]
  let accent: Rgb = [255, 255, 255]
  let dropped = 0

  return {
    group,
    background,
    begin(nextLine, nextAccent) {
      line = nextLine
      accent = nextAccent
      dropped = 0
      for (const l of lines) l.count = 0
      dots.count = 0
      glintSprites.count = 0
    },
    segment(x1, y1, x2, y2, widthIndex, dashed, isAccent, alpha) {
      const l = lineAt(widthIndex, dashed), i = l.count
      if (i >= SEGMENT_CAPACITY) { dropped++; return }
      const o = i * 6, p = l.positions, c = l.colors, rgb = isAccent ? accent : line, k = alpha / 255
      p[o] = x1; p[o + 1] = y1; p[o + 2] = 0; p[o + 3] = x2; p[o + 4] = y2; p[o + 5] = 0
      c[o] = c[o + 3] = rgb[0] * k; c[o + 1] = c[o + 4] = rgb[1] * k; c[o + 2] = c[o + 5] = rgb[2] * k
      if (dashed) { l.distances[i * 2] = 0; l.distances[i * 2 + 1] = Math.hypot(x2 - x1, y2 - y1) }
      l.count = i + 1
    },
    dot(x, y, size, alpha) { if (!put(dots, x, y, size, line, alpha)) dropped++ },
    glint(x, y, radius, alpha) { if (!put(glintSprites, x, y, radius, accent, alpha)) dropped++ },
    end() {
      for (const l of lines) {
        l.geometry.instanceCount = l.count
        l.mesh.visible = l.count > 0
        upload(l.buffers[0], l.count * 6)
        upload(l.buffers[1], l.count * 6)
        upload(l.buffers[2], l.count * 2)
      }
      for (const s of [dots, glintSprites]) {
        s.mesh.count = s.count
        upload(s.mesh.instanceMatrix, s.count * 16)
        upload(s.mesh.instanceColor!, s.count * 3)
      }
    },
    resize(w, h) {
      group.position.set(-w / 2, h / 2, 0)
      group.scale.set(1, -1, 1)
    },
    stats: () => ({ segments: lines.reduce((sum, l) => sum + l.count, 0), dropped }),
    batch(widthIndex, dashed) {
      const { positions, colors, count } = lineAt(widthIndex, dashed)
      return { positions, colors, count }
    },
    dispose() {
      for (const l of lines) { l.geometry.dispose(); l.material.dispose() }
      for (const s of [dots, glintSprites]) { s.shape.dispose(); s.material.dispose(); s.mesh.dispose() }
    },
  }
}
