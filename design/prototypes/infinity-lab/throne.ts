// Preview only: an entrance on page load (a figure at ease on a tall chair, drawn in the page's own lines, an original
// drawing) and a toned-down "purple" cursor that quietly erases what it passes over. Built like main.ts.
import { ColorManagement, LinearSRGBColorSpace, NoToneMapping, OrthographicCamera, Scene, WebGLRenderer } from 'three'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { createEngine } from '../../../lib/schematic/engine'
import { L, RAD, TAU, box, discard, flush, glint, lerp, setCam, setLight, span, type Vec3 } from '../../../lib/schematic/kit'
import { createRenderer, type Renderer, type Rgb } from '../../../lib/schematic/renderer'

gsap.registerPlugin(ScrollTrigger)
ColorManagement.enabled = false
const root = document.documentElement
const PURPLE: Rgb = [162, 77, 255]
const INTRO = { end: 5.2, leave: 4.4, words: 2.7 }
const HOLE = 30
const TRAIL = { radius: 24, life: 0.7 }

// ---------- the cursor: purple, quiet ----------
function createCursor() {
  const page = createRenderer()
  const over = createRenderer() // its own pass, so the cursor stays purple whatever colour the page loaded in
  const pointer = { x: 0, y: 0, k: 0 }
  const trail: { x: number; y: number; age: number }[] = []
  let last = performance.now(), time = 0

  const clearance = (x: number, y: number) => {
    let least = pointer.k > 0.05 ? Math.hypot(x - pointer.x, y - pointer.y) - HOLE * pointer.k : 1e9
    for (const p of trail) least = Math.min(least, Math.hypot(x - p.x, y - p.y) - TRAIL.radius * (1 - p.age / TRAIL.life))
    return least
  }
  const near = (ax: number, ay: number, bx: number, by: number) => {
    const minX = Math.min(ax, bx) - 40, maxX = Math.max(ax, bx) + 40, minY = Math.min(ay, by) - 40, maxY = Math.max(ay, by) + 40
    const inside = (p: { x: number; y: number }) => p.x > minX && p.x < maxX && p.y > minY && p.y < maxY
    return (pointer.k > 0.05 && inside(pointer)) || trail.some(inside)
  }
  const ring = (r: number, alpha: number, from: number, turn: number) => {
    for (let i = 0; i < 20; i++) {
      const a = from + (turn * i) / 20, b = from + (turn * (i + 1)) / 20
      over.segment(pointer.x + Math.cos(a) * r, pointer.y + Math.sin(a) * r, pointer.x + Math.cos(b) * r, pointer.y + Math.sin(b) * r, 1, false, true, alpha)
    }
  }

  const renderer: Renderer = {
    ...page,
    begin(line, accent) {
      const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000)
      last = now
      time += dt
      for (const p of trail) p.age += dt
      while (trail.length && trail[0].age >= TRAIL.life) trail.shift()
      const tip = trail.at(-1)
      if (pointer.k > 0.4 && (!tip || Math.hypot(tip.x - pointer.x, tip.y - pointer.y) > 12)) trail.push({ x: pointer.x, y: pointer.y, age: 0 })
      page.begin(line, accent)
      over.begin(line, PURPLE)
    },
    segment(x1, y1, x2, y2, wi, dashed, accent, alpha) {
      if (!near(x1, y1, x2, y2)) { page.segment(x1, y1, x2, y2, wi, dashed, accent, alpha); return }
      const n = Math.min(120, Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 6)))
      for (let i = 0; i < n; i++) {
        const ax = x1 + ((x2 - x1) * i) / n, ay = y1 + ((y2 - y1) * i) / n, bx = x1 + ((x2 - x1) * (i + 1)) / n, by = y1 + ((y2 - y1) * (i + 1)) / n
        const c = clearance((ax + bx) / 2, (ay + by) / 2)
        if (c < 0) continue
        if (c < 5) over.segment(ax, ay, bx, by, wi, dashed, true, Math.max(alpha, 0.6))
        else page.segment(ax, ay, bx, by, wi, dashed, accent, alpha)
      }
    },
    dot(x, y, size, alpha) { if (clearance(x, y) >= 0) page.dot(x, y, size, alpha) },
    glint(x, y, radius, alpha) { if (clearance(x, y) >= 0) page.glint(x, y, radius, alpha) },
    setLens(x, y, k) { pointer.x = x; pointer.y = y; pointer.k = k },
    end() {
      if (pointer.k > 0.01) {
        over.glint(pointer.x, pointer.y, 4.5 * pointer.k, pointer.k)
        ring(13, 0.55 * pointer.k, time * 3, Math.PI * 1.3)
        for (let j = 0; j < 3; j++) {
          const a = time * (1.6 + j * 0.4) + j * 2.1
          over.glint(pointer.x + Math.cos(a) * 20, pointer.y + Math.sin(a) * 20, 1.2, 0.8 * pointer.k)
        }
      }
      page.end()
      over.end()
    },
    resize(w, h) { page.resize(w, h); over.resize(w, h) },
  }
  return { renderer, over }
}

// ---------- the entrance ----------
type Stroke = [a: Vec3, b: Vec3, from: number, alpha: number, accent: number]
const strokes: Stroke[] = []
const line = (a: Vec3, b: Vec3, from: number, alpha = 0.9, accent = 0) => strokes.push([a, b, from, alpha, accent])
const path = (points: Vec3[], from: number, alpha = 0.9, accent = 0) => points.slice(1).forEach((p, i) => line(points[i], p, from + i * 0.04, alpha, accent))
const hoop = (c: Vec3, rx: number, ry: number, from: number) =>
  path(Array.from({ length: 25 }, (_, i): Vec3 => [c[0] + Math.cos((i / 24) * TAU) * rx, c[1] + Math.sin((i / 24) * TAU) * ry, c[2]]), from, 1)
// a limb is two edges, so it reads as a body and not as a stick
function limb(a: Vec3, b: Vec3, wa: number, wb: number, from: number) {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len
  for (const s of [-1, 1]) line([a[0] + nx * wa * s, a[1] + ny * wa * s, a[2]], [b[0] + nx * wb * s, b[1] + ny * wb * s, b[2]], from, 1)
  line([b[0] + nx * wb, b[1] + ny * wb, b[2]], [b[0] - nx * wb, b[1] - ny * wb, b[2]], from + 0.1, 0.8)
}

// the chair: tall, pointed back, broad arms
const Z = -0.85
for (const s of [-1, 1]) {
  path([[s * 1.25, 0.75, Z], [s * 1.25, 4.9, Z], [0, 6.2, Z]], 0.55, 0.95)
  path([[s * 1.0, 1.8, Z], [s * 1.0, 4.7, Z], [0, 5.75, Z]], 0.8, 0.55)
  path([[s * 0.5, 1.8, Z], [s * 0.5, 5.1, Z]], 1.0, 0.3)
  path([[s * 1.25, 2.45, Z], [s * 1.55, 2.45, Z], [s * 1.55, 2.45, 0.6], [s * 1.2, 2.45, 0.6], [s * 1.2, 2.45, Z]], 0.9, 0.9)
  path([[s * 1.55, 2.45, 0.6], [s * 1.55, 0.75, 0.6]], 1.1, 0.7)
  line([s * 1.25, 4.9, Z], [s * 1.25, 5.6, Z], 1.2, 0.8, 1)
}
line([0, 6.2, Z], [0, 6.9, Z], 1.3, 1, 1)
// the figure: at ease, head resting on one hand, one leg crossed over
const f = 1.45
hoop([0.2, 3.62, -0.4], 0.27, 0.33, f)
path([[-0.06, 3.82, -0.38], [0.1, 3.99, -0.38], [0.36, 3.94, -0.38], [0.5, 3.74, -0.38]], f + 0.2)
path([[0.1, 3.99, -0.38], [0.14, 3.8, -0.2], [0.07, 3.64, -0.14]], f + 0.5, 0.8)
path([[-0.62, 3.0, -0.5], [-0.14, 3.2, -0.45], [0.12, 3.28, -0.42], [0.34, 3.2, -0.45], [0.68, 3.0, -0.5]], f + 0.25)
path([[-0.62, 3.0, -0.5], [-0.4, 1.95, -0.35], [0.4, 1.95, -0.35], [0.68, 3.0, -0.5]], f + 0.35)
path([[-0.14, 3.2, -0.25], [0.02, 2.3, -0.2], [0.34, 3.2, -0.25]], f + 0.5, 0.75)
limb([0.62, 2.95, -0.45], [1.38, 2.55, 0.1], 0.14, 0.11, f + 0.5)
limb([1.38, 2.55, 0.1], [0.55, 3.38, -0.15], 0.11, 0.07, f + 0.7)
path([[0.55, 3.38, -0.15], [0.44, 3.5, -0.12], [0.4, 3.64, -0.12]], f + 0.9)
limb([-0.6, 2.95, -0.45], [-1.36, 2.52, -0.2], 0.14, 0.11, f + 0.55)
limb([-1.36, 2.52, -0.2], [-1.38, 2.5, 0.62], 0.11, 0.07, f + 0.75)
path([[-1.38, 2.5, 0.62], [-1.38, 2.28, 0.72], [-1.3, 2.18, 0.72]], f + 0.9)
limb([-0.25, 1.95, -0.25], [-0.5, 2.0, 0.7], 0.2, 0.15, f + 0.7)
limb([-0.5, 2.0, 0.7], [-0.48, 0.85, 0.85], 0.15, 0.09, f + 0.9)
path([[-0.48, 0.85, 0.85], [-0.72, 0.77, 1.05], [-0.35, 0.77, 1.05], [-0.48, 0.85, 0.85]], f + 1.05)
limb([0.28, 1.95, -0.25], [0.22, 2.5, 0.65], 0.2, 0.15, f + 0.75)
limb([0.22, 2.5, 0.65], [-0.85, 2.0, 1.0], 0.15, 0.09, f + 0.95)
path([[-0.85, 2.0, 1.0], [-1.16, 1.82, 1.08], [-0.9, 1.86, 1.08], [-0.85, 2.0, 1.0]], f + 1.1)
for (const s of [-1, 1]) path([[s * 0.4, 1.95, -0.3], [s * 0.95, 1.5, 0.1], [s * 1.05, 0.78, 0.3]], f + 0.6, 0.6)

function drawEntrance(t: number, W: number, H: number, phone: boolean) {
  const k = span(t, 0, INTRO.leave), out = span(t, INTRO.leave, INTRO.end)
  setCam(0, 3.0, 0, lerp(-9, 3, k) * RAD, lerp(1, 7, k) * RAD, lerp(phone ? 34 : 21, phone ? 29 : 17.5, k) - out * 9, W * 0.5, H * 0.45)
  setLight(0, 0, 60, 0.25)
  const fade = 1 - out
  for (let i = 0; i < 56; i++) { // light from behind the chair
    const a = (i / 56) * TAU + t * 0.05, r0 = 2.7 + (i % 3) * 0.25, r1 = r0 + 1.4 + (i % 5) * 0.9
    L(Math.cos(a) * r0, 3.4 + Math.sin(a) * r0, -2.2, Math.cos(a) * r1, 3.4 + Math.sin(a) * r1, -2.2, 0.28 * span(t, 1.8, 3.2) * fade, i % 4 === 0 ? 1 : 0)
  }
  for (let i = 0; i < 3; i++) { // three steps up to it
    const w = 3.4 - i * 0.65, d = 2.1 - i * 0.35
    box(-w, i * 0.25, -d, w, (i + 1) * 0.25, d, 0.75 * span(t, 0.1 + i * 0.15, 0.7 + i * 0.15) * fade)
  }
  for (const [a, b, from, alpha, accent] of strokes) {
    const g = span(t, from, from + 0.45)
    if (g > 0) L(a[0], a[1], a[2], lerp(a[0], b[0], g), lerp(a[1], b[1], g), lerp(a[2], b[2], g), alpha * fade, accent, 0, accent)
  }
  if (t > INTRO.words - 0.3 && out < 0.8) {
    glint(0.11, 3.65, -0.1, 1.8)
    glint(0.31, 3.65, -0.1, 1.8)
  }
}

// ---------- the page ----------
const STYLE = `
html.entrance main, html.entrance .bar { opacity: 0; pointer-events: none; }
main, .bar { transition: opacity 0.7s ease-out; }
.words { position: fixed; z-index: 30; left: 0; right: 0; bottom: max(6vh, 52px); padding: 0 20px; text-align: center; pointer-events: none; opacity: 0; transition: opacity 0.8s ease-out; color: #eceae2; }
.words p { margin: 0; }
.words .jp { font: 600 clamp(22px, 3.4vw, 40px)/1.3 "Noto Serif JP", serif; letter-spacing: 0.12em; }
.words .ro { margin-top: 4px; font: italic 400 clamp(14px, 1.5vw, 18px)/1.4 var(--sans); color: var(--accent); }
.words .en { font: 400 clamp(13px, 1.2vw, 15px)/1.4 var(--sans); color: #a8a69c; }
.aside { position: fixed; z-index: 31; right: 16px; bottom: 14px; font: 500 11px/1 var(--mono); letter-spacing: 0.06em; text-transform: uppercase; color: #eceae2; background: rgba(6,6,5,0.86); border: 1px solid rgba(236,234,226,0.3); border-radius: 999px; padding: 9px 12px; cursor: pointer; }
`

function start() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const fine = matchMedia('(pointer: fine)').matches
  const gl = new WebGLRenderer({ antialias: true, alpha: false })
  gl.outputColorSpace = LinearSRGBColorSpace
  gl.toneMapping = NoToneMapping
  const holder = document.createElement('div')
  holder.id = 'scene'
  holder.setAttribute('aria-hidden', 'true')
  holder.style.cssText = 'position:fixed;inset:0;z-index:0;pointer-events:none'
  holder.append(gl.domElement)
  document.body.prepend(holder)
  const scene = new Scene()
  const camera = new OrthographicCamera()
  camera.position.z = 10
  camera.near = 0
  camera.far = 100
  const cursor = createCursor()
  scene.add(cursor.renderer.group, cursor.over.group)
  scene.background = cursor.renderer.background
  const engine = createEngine(cursor.renderer, { reduce, fine })
  let W = 1, H = 1
  const size = () => {
    W = root.clientWidth
    H = innerHeight
    gl.setPixelRatio(Math.min(devicePixelRatio, W < 720 ? 1.5 : 2))
    gl.setSize(W, H)
    Object.assign(camera, { left: -W / 2, right: W / 2, top: H / 2, bottom: -H / 2 })
    camera.updateProjectionMatrix()
    cursor.renderer.resize(W, H)
    engine.resize()
  }
  size()
  addEventListener('resize', size)
  const lenis = !reduce && fine ? new Lenis({ lerp: 0.128 }) : null
  lenis?.on('scroll', ScrollTrigger.update)

  const colour = (token: string): Rgb => {
    const n = parseInt(getComputedStyle(root).getPropertyValue(token).trim().slice(1), 16)
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  }
  const lineColour = colour('--line'), accent = colour('--accent')

  const style = document.createElement('style')
  style.textContent = STYLE
  document.head.append(style)
  const words = document.createElement('div')
  words.className = 'words'
  words.innerHTML = '<p class="jp" lang="ja">ようこそ、私の世界へ</p><p class="ro">Yōkoso, watashi no sekai e.</p><p class="en">Welcome to my world.</p>'
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'aside'
  document.body.append(words, button)

  let t = 0
  let playing = !reduce
  const play = () => {
    scrollTo(0, 0)
    t = 0
    playing = true
    root.classList.add('entrance')
    button.textContent = 'Skip'
    lenis?.stop()
  }
  const finish = () => {
    playing = false
    root.classList.remove('entrance')
    words.style.opacity = '0'
    button.textContent = 'Replay entrance'
    lenis?.start()
  }
  // any sign of wanting to get on with it skips ahead
  const hurry = (e: Event) => { if (playing && e.target !== button && t < INTRO.leave) t = INTRO.leave }
  for (const type of ['pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(type, hurry, { passive: true })
  button.addEventListener('click', () => (playing ? finish() : play()))
  if (playing) play()
  else finish()

  document.addEventListener('click', e => {
    const id = (e.target as Element).closest?.('a[href^="#"]')?.getAttribute('href')?.slice(1)
    if (!id) return
    const y = engine.positionOf(id)
    if (y === null) return
    e.preventDefault()
    if (lenis) lenis.scrollTo(y)
    else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' })
  })

  let last = 0, clock = 0
  gsap.ticker.add(time => {
    const dt = Math.min(0.05, time - last)
    last = time
    lenis?.raf(time * 1000)
    if (playing) {
      t += dt
      words.style.opacity = t > INTRO.words && t < INTRO.leave ? '1' : '0'
      discard()
      const r = cursor.renderer
      r.background.setRGB(0, 0, 0)
      r.setLens(0, 0, 0)
      r.begin(lineColour, accent)
      drawEntrance(t, W, H, W < 720)
      flush(1, r)
      r.end()
      if (t >= INTRO.end) finish()
    } else {
      clock += dt // the page's own clock starts when the entrance is over, so the landing model grows in then
      engine.frame(clock)
    }
    gl.render(scene, camera)
  })
  gsap.ticker.lagSmoothing(0)
}

try {
  if (document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true })) start()
  else root.classList.remove('live')
} catch (error) {
  console.warn('The 3D could not start; showing the page without it.', error)
  root.classList.remove('live')
}
