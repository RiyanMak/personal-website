// Preview only. Runs the finished page's engine (as app/components/schematic/Stage.tsx does, without React), draws it
// through the lab's effects, and adds a switcher. build.py in this folder explains how the preview page is made.
import { ColorManagement, LinearSRGBColorSpace, NoToneMapping, OrthographicCamera, Scene, WebGLRenderer } from 'three'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { createEngine } from '../../../lib/schematic/engine'
import { EYES, ZENO, createLab, type Mode } from './effects'

gsap.registerPlugin(ScrollTrigger)
ColorManagement.enabled = false
const root = document.documentElement

const MODES: { mode: Mode; label: string; hint: string; accent?: string }[] = [
  { mode: 'infinity', label: '1 · Infinity', hint: 'Move your mouse over lines. The travelling lights slow down and never reach it.' },
  { mode: 'blue', label: '2 · Blue', accent: 'blue', hint: 'Move your mouse. The drawing is pulled in and twisted towards it.' },
  { mode: 'red', label: '2 · Red', accent: 'red', hint: 'Move your mouse, then click for a shockwave.' },
  { mode: 'purple', label: '2 · Purple', accent: 'purple', hint: 'Swipe across the drawing. It is erased, then rebuilds itself.' },
  { mode: 'eyes', label: '3 · Six Eyes', hint: 'Move your mouse to see through: the grid, joints and faint lines show.' },
  { mode: 'void', label: '4 · Void', hint: 'Press and hold anywhere. Let go to resume.' },
  { mode: 'bend', label: 'Current', hint: 'The effect you have now: space bends round your mouse.' },
]

const STYLE = `
.lab { position: fixed; z-index: 30; top: 52px; left: 50%; translate: -50% 0; display: flex; flex-direction: column; align-items: center; gap: 6px; max-width: calc(100vw - 20px); pointer-events: none; }
.lab-row { display: flex; gap: 4px; max-width: 100%; overflow-x: auto; padding: 4px; border: 1px solid rgba(236,234,226,0.28); border-radius: 999px; background: rgba(6,6,5,0.86); pointer-events: auto; }
.lab button { flex: none; font: 500 11px/1 var(--mono); letter-spacing: 0.04em; text-transform: uppercase; color: #eceae2; background: none; border: 0; border-radius: 999px; padding: 8px 11px; cursor: pointer; }
.lab button[aria-pressed="true"] { background: var(--accent); color: #0c0c0a; }
.lab p { transition: opacity 0.6s; margin: 0; padding: 4px 10px; border-radius: 6px; background: rgba(6,6,5,0.8); color: #c9c7bd; font: 400 12px/1.35 var(--sans); text-align: center; }
.lab-note { position: fixed; z-index: 25; left: 0; top: 0; pointer-events: none; font: 500 10px/1.4 var(--mono); letter-spacing: 0.04em; color: #eceae2; white-space: pre; opacity: 0; }
body { user-select: none; -webkit-user-select: none; }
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

  const lab = createLab()
  scene.add(lab.renderer.group)
  scene.background = lab.renderer.background
  const readDeep = () => {
    const n = parseInt(getComputedStyle(root).getPropertyValue('--deep').trim().slice(1), 16)
    lab.setDeep(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255)
  }
  readDeep()
  let engine = createEngine(lab.renderer, { reduce, fine })
  const size = () => {
    const w = root.clientWidth, h = innerHeight
    gl.setPixelRatio(Math.min(devicePixelRatio, w < 720 ? 1.5 : 2))
    gl.setSize(w, h)
    Object.assign(camera, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 })
    camera.updateProjectionMatrix()
    lab.renderer.resize(w, h)
    engine.resize()
  }
  size()
  addEventListener('resize', size)
  const lenis = !reduce && fine ? new Lenis({ lerp: 0.128 }) : null
  lenis?.on('scroll', ScrollTrigger.update)

  // ---------- the switcher ----------
  const style = document.createElement('style')
  style.textContent = STYLE
  document.head.append(style)
  const panel = document.createElement('div')
  panel.className = 'lab'
  const row = document.createElement('div')
  row.className = 'lab-row'
  row.setAttribute('role', 'group')
  row.setAttribute('aria-label', 'Pointer effect')
  const hint = document.createElement('p')
  panel.append(row, hint)
  const note = document.createElement('div')
  note.className = 'lab-note'
  let fade = 0
  document.body.append(panel, note)

  function choose(mode: Mode) {
    const entry = MODES.find(m => m.mode === mode)!
    lab.setMode(mode)
    lenis?.start()
    hint.textContent = entry.hint
    hint.style.opacity = '1'
    clearTimeout(fade)
    fade = window.setTimeout(() => { hint.style.opacity = '0' }, 4500) // out of the way of the section titles
    for (const button of row.querySelectorAll('button')) button.setAttribute('aria-pressed', String(button.dataset.mode === mode))
    if (entry.accent && root.dataset.accent !== entry.accent) {
      // the engine reads the colours when it starts, so a new colour means a fresh engine on the same drawing
      root.dataset.accent = entry.accent
      readDeep()
      const y = scrollY
      engine.destroy()
      engine = createEngine(lab.renderer, { reduce, fine })
      engine.resize()
      scrollTo(0, y)
    }
  }
  for (const m of MODES) {
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.mode = m.mode
    button.textContent = m.label
    button.addEventListener('click', () => choose(m.mode))
    row.append(button)
  }
  choose('infinity')

  // ---------- holding and clicking ----------
  const release = () => { lab.state.held = false; lenis?.start() }
  addEventListener('pointerdown', e => {
    if (e.button !== 0 || (e.target as Element).closest('a, button, .lab')) return
    if (lab.state.mode === 'red') lab.shock(e.clientX, e.clientY)
    if (lab.state.mode === 'void') { lab.state.held = true; lenis?.stop() }
  })
  addEventListener('pointerup', release)
  addEventListener('pointercancel', release)
  addEventListener('blur', release)
  document.addEventListener('click', e => {
    const id = (e.target as Element).closest?.('a[href^="#"]')?.getAttribute('href')?.slice(1)
    if (!id) return
    const y = engine.positionOf(id)
    if (y === null) return
    e.preventDefault()
    if (lenis) lenis.scrollTo(y)
    else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' })
  })

  // ---------- one loop; holding the void slows the page's own clock to a stop ----------
  let last = 0
  let clock = 0
  gsap.ticker.add(time => {
    clock += (time - last) * (1 - lab.state.voidness)
    last = time
    lenis?.raf(time * 1000)
    engine.frame(clock)
    gl.render(scene, camera)
    const { x, y, k } = lab.pointer
    const mode = lab.state.mode
    note.style.opacity = String(mode === 'eyes' || mode === 'infinity' ? k : 0)
    if (mode === 'eyes') {
      note.textContent = `${lab.state.inLens} lines in view\n${Math.round(lab.state.lengthInLens)} px of wire\nx ${Math.round(x)}  y ${Math.round(y)}`
      note.style.transform = `translate(${x + EYES * 0.72}px, ${y + EYES * 0.72}px)`
    } else if (mode === 'infinity') {
      note.textContent = '1   ½   ¼   ⅛'
      note.style.transform = `translate(${x + ZENO.inner + 6}px, ${y - 7}px)`
    }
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
