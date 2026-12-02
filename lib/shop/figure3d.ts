// The avatar being worn as a small 3D figure (three.js): its drawing built from blocks, standing on a disc of glass.
// It sways, turns to a pointer, spins once when asked or pressed, and can be dragged round.
import * as THREE from 'three'
import { SIZE, build, cellKey, type Model } from './avatars'
import { STILL_AT, spinPet } from './pets'
import { calm, glass, mix, pageColours, stage } from './scene3d'

const DEPTH = 4 // cells: how thick a body is, as in draw.ts
const FLOOR = SIZE - 1 // the grid row whose top the body stands on
const EYE = 0.25 // cells an eye stands off the face
const BALL = 0.58 // cells: a loose ball's radius, as in draw.ts
const UNIT = 0.23 // one cell, in the scene's units
const MOST = SIZE * SIZE * 2, MOST_LOOSE = 128 // blocks and balls there is room for
const DISC_R = 1.75, DISC_H = 0.2
const REST_YAW = -0.5, FOLLOW = 0.5 // rad: where it faces, and how far it turns to a pointer
const SPIN = 0.9 // s one spin takes
const DRAG = 0.012 // rad per px dragged
const TAP = 5 // px: a press that moves less than this is a press, not a drag
const TURN = Math.PI * 2

export interface Voxel { x: number; y: number; z: number; deep: number; size: number; colour: string }

/** Where the blocks of a body stand, in cells: x from its middle, y up from the floor, z towards the viewer. */
export function voxels({ cells }: Model): Voxel[] {
  const blocks: Voxel[] = []
  for (const cell of cells.values()) {
    const x = cell.x + 0.5 - SIZE / 2, y = FLOOR - cell.y - 0.5
    // an eye is on the face only: the block behind it takes its neighbour's colour, as in draw.ts
    const behind = cell.eye ? cells.get(cellKey(cell.x - 1, cell.y))?.colour ?? cell.colour : cell.colour
    blocks.push({ x, y, z: 0, deep: DEPTH, size: cell.alpha, colour: behind })
    if (cell.eye) blocks.push({ x, y, z: (DEPTH + EYE) / 2, deep: EYE, size: 1, colour: cell.colour })
  }
  return blocks
}

export interface Figure {
  /** One full turn. */
  spin(): void
  /** Takes up a new avatar or new page colours. With reduced motion nothing else redraws it. */
  refresh(): void
  dispose(): void
}

// a flat disc that fades out towards its rim: the glow under the glass, and the shadow under the feet
const halo = (opacity: number) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { tint: { value: new THREE.Color(0x000000) }, opacity: { value: opacity } },
  vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform vec3 tint; uniform float opacity; varying vec2 at; void main() { gl_FragColor = vec4(tint, opacity * (1.0 - smoothstep(0.0, 0.5, distance(at, vec2(0.5))))); }',
})

/** `id` says which avatar to show, asked on every frame. Throws if the browser gives no WebGL. */
export function createFigure(canvas: HTMLCanvasElement, id: () => string): Figure {
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60)
  camera.position.set(0, 3.1, 11.5)
  camera.lookAt(0, 1.55, 0)
  const sun = new THREE.DirectionalLight(0xffffff, 1.5)
  sun.position.set(3, 6, 5)
  scene.add(new THREE.HemisphereLight(0xffffff, 0x404050, 2.1), sun)

  // ── the disc of glass it stands on, a glow under it and a shadow on it ──
  const pane = glass(), glow = halo(0.7), shade = halo(0.45)
  const rim = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5 })
  const flat = (radius: number, material: THREE.Material, y: number) => {
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(radius, 48), material)
    mesh.rotation.x = -Math.PI / 2
    mesh.position.y = y
    scene.add(mesh)
  }
  flat(DISC_R * 1.4, glow, -DISC_H - 0.02)
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(DISC_R, DISC_R, DISC_H, 72), pane)
  disc.position.y = -DISC_H / 2
  const edge = new THREE.Mesh(new THREE.TorusGeometry(DISC_R, 0.012, 8, 96), rim)
  edge.rotation.x = Math.PI / 2
  scene.add(disc, edge)
  flat(DISC_R * 0.62, shade, 0.004)

  // ── the figure: one box per block and one sphere per loose ball, laid out again for every frame of its animation ──
  const figure = new THREE.Group()
  figure.scale.setScalar(UNIT)
  figure.rotation.y = REST_YAW
  scene.add(figure)
  const boxes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), MOST)
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(BALL, 14, 10), new THREE.MeshLambertMaterial(), MOST_LOOSE)
  for (const mesh of [boxes, balls]) {
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    mesh.frustumCulled = false // its bounds would be those of the first frame
    figure.add(mesh)
  }
  // the browser turns any CSS colour into #rrggbb, as draw.ts has it do
  const pen = document.createElement('canvas').getContext('2d'), spot = new THREE.Object3D(), tone = new THREE.Color()
  const colourOf = (css: string) => {
    if (!pen) return tone.set(css)
    pen.fillStyle = css
    return tone.set(String(pen.fillStyle))
  }
  const place = (mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, wide: number, deep: number, colour: string) => {
    spot.position.set(x, y, z)
    spot.scale.set(wide, wide, deep)
    spot.updateMatrix()
    mesh.setMatrixAt(i, spot.matrix)
    mesh.setColorAt(i, colourOf(colour))
  }
  function lay(time: number) {
    const model = build(id(), time, getComputedStyle(document.documentElement).getPropertyValue('--accent').trim())
    const blocks = voxels(model).slice(0, MOST), loose = model.loose.slice(0, MOST_LOOSE)
    blocks.forEach((b, i) => place(boxes, i, b.x, b.y, b.z, b.size, b.deep, b.colour))
    // a ball that is fading is drawn smaller, since every ball shares one material
    loose.forEach((b, i) => place(balls, i, b.x + 0.5 - SIZE / 2, FLOOR - b.y - 0.5, b.z, Math.sqrt(b.alpha), Math.sqrt(b.alpha), b.colour))
    boxes.count = blocks.length
    balls.count = loose.length
    for (const mesh of [boxes, balls]) {
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
  }

  // ── turning: a sway, a pointer, a spin, and a drag that eases back when let go ──
  let spun = -SPIN, pull = 0, held = false, lastX = 0, moved = 0
  const view = stage(canvas, scene, camera, now => {
    lay(now)
    const box = canvas.getBoundingClientRect(), { pointer } = view
    const follow = pointer.on ? Math.max(-1, Math.min(1, (pointer.x - box.left - box.width / 2) / 520)) * FOLLOW : 0
    const left = Math.max(0, 1 - (now - spun) / SPIN)
    if (!held) pull *= 0.92
    figure.rotation.y = REST_YAW + follow + Math.sin(now * 0.9) * (pointer.on ? 0.1 : 0.3) + pull + TURN * left ** 3
  })
  const onDown = (event: PointerEvent) => {
    held = true
    moved = 0
    lastX = event.clientX
    canvas.setPointerCapture(event.pointerId)
  }
  const onDrag = (event: PointerEvent) => {
    if (!held) return
    moved += Math.abs(event.clientX - lastX)
    pull += (event.clientX - lastX) * DRAG
    lastX = event.clientX
    if (!calm()) return
    figure.rotation.y = REST_YAW + pull // no frames are running, so the drag draws for itself
    view.draw()
  }
  const spin = () => { spun = performance.now() / 1000 }
  const onUp = () => { held = false }
  // a press spins it, and its flat drawings elsewhere on the page with it
  const onPress = () => {
    if (moved >= TAP) return
    spin()
    spinPet(id())
  }
  canvas.addEventListener('pointerdown', onDown)
  canvas.addEventListener('pointermove', onDrag)
  canvas.addEventListener('pointerup', onUp)
  canvas.addEventListener('click', onPress)
  canvas.addEventListener('pointercancel', onUp)

  function refresh() {
    const { accent, line } = pageColours()
    pane.uniforms.tint.value = mix(line, accent, 0.25)
    glow.uniforms.tint.value = accent
    rim.color = line
    if (calm()) lay(STILL_AT)
    view.draw()
  }
  refresh()

  return {
    refresh,
    spin,
    dispose() {
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onDrag)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('click', onPress)
      canvas.removeEventListener('pointercancel', onUp)
      view.dispose()
    },
  }
}
