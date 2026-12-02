// Preview only: the entrance with Riyan's figure holding a laptop, beside the one on the site, using the site's own
// drawing code. Build:
//   NODE_PATH=<repo>/node_modules npx esbuild main.ts --bundle --minify --format=iife --outfile=<out>/app.js
import { ColorManagement, LinearSRGBColorSpace, NoToneMapping, OrthographicCamera, Scene, WebGLRenderer } from 'three'
import { discard, flush, setViewport } from '../../../lib/schematic/kit'
import { createRenderer, type Rgb } from '../../../lib/schematic/renderer'
import { ENTRANCE, drawEntrance as drawSite } from '../../../lib/schematic/entrance'
import { drawEntrance as drawLaptop } from './entrance'

ColorManagement.enabled = false
const LINE: Rgb = [236, 234, 226], ACCENT: Rgb = [162, 77, 255], BG: Rgb = [24, 5, 52]
const HOLD = 1.2 // seconds on the finished scene before it breaks, so the pose can be looked at

const gl = new WebGLRenderer({ antialias: true, alpha: false })
gl.outputColorSpace = LinearSRGBColorSpace
gl.toneMapping = NoToneMapping
document.getElementById('scene')!.append(gl.domElement)
const scene = new Scene()
const camera = new OrthographicCamera()
camera.position.z = 10
const renderer = createRenderer()
scene.add(renderer.group)
renderer.background.setRGB(BG[0] / 255, BG[1] / 255, BG[2] / 255)
scene.background = renderer.background

let W = 1, H = 1
const size = () => {
  W = document.documentElement.clientWidth
  H = innerHeight
  gl.setPixelRatio(Math.min(devicePixelRatio, 2))
  gl.setSize(W, H)
  Object.assign(camera, { left: -W / 2, right: W / 2, top: H / 2, bottom: -H / 2 })
  camera.updateProjectionMatrix()
  renderer.resize(W, H)
  setViewport(W, H)
}
size()
addEventListener('resize', size)

const words = document.getElementById('words')!
const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-v]')]
let version = 'laptop', t = 0, paused = false
const pick = (v: string) => {
  version = v
  t = 0
  buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v)))
}
buttons.forEach(b => b.addEventListener('click', () => pick(b.dataset.v!)))
document.getElementById('replay')!.addEventListener('click', () => { t = 0 })
const hold = document.getElementById('hold')!
hold.addEventListener('click', () => {
  paused = !paused
  hold.setAttribute('aria-pressed', String(paused))
  if (paused) t = ENTRANCE.leave - 0.01
})

let last = performance.now()
const tick = (now: number) => {
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  if (!paused) t = (t + dt) % (ENTRANCE.end + HOLD + 0.6)
  // the scene holds still for HOLD seconds before breaking, then loops
  const shown = t < ENTRANCE.leave ? t : t < ENTRANCE.leave + HOLD ? ENTRANCE.leave - 0.01 : t - HOLD
  words.style.opacity = shown > ENTRANCE.words && shown < ENTRANCE.leave ? '1' : '0'
  discard()
  renderer.setLens(0, 0, 0)
  renderer.begin(LINE, ACCENT)
  ;(version === 'laptop' ? drawLaptop : drawSite)(Math.min(shown, ENTRANCE.end), W, H)
  flush(1, renderer)
  renderer.end()
  gl.render(scene, camera)
  requestAnimationFrame(tick)
}
requestAnimationFrame(tick)
