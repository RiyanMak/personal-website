// Preview only: the real landing page (server HTML + CSS from a running copy) driven by the site's own engine, with
// the music badge and section dropped in by build.py. Mirrors app/components/schematic/Stage.tsx without React.
//   python3 build.py http://localhost:4400 <out>/index.html
//   NODE_PATH=<repo>/node_modules npx esbuild main.ts --bundle --minify --format=iife --outfile=<out>/app.js
import { ColorManagement, LinearSRGBColorSpace, NoToneMapping, OrthographicCamera, Scene, WebGLRenderer } from 'three'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { createEngine } from '../../../lib/schematic/engine'
import { createRenderer } from '../../../lib/schematic/renderer'

gsap.registerPlugin(ScrollTrigger)
ColorManagement.enabled = false
const root = document.documentElement

function start() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const fine = matchMedia('(pointer: fine)').matches
  const gl = new WebGLRenderer({ antialias: true, alpha: false })
  gl.outputColorSpace = LinearSRGBColorSpace
  gl.toneMapping = NoToneMapping
  gl.domElement.id = 'scene'
  gl.domElement.setAttribute('aria-hidden', 'true')
  gl.domElement.style.cssText = 'position:fixed;inset:0;z-index:0;pointer-events:none'
  document.body.prepend(gl.domElement)
  const scene = new Scene()
  const camera = new OrthographicCamera()
  camera.position.z = 10
  camera.near = 0
  camera.far = 100
  const renderer = createRenderer()
  scene.add(renderer.group)
  scene.background = renderer.background
  const engine = createEngine(renderer, { reduce, fine })
  const size = () => {
    const W = root.clientWidth, H = innerHeight
    gl.setPixelRatio(Math.min(devicePixelRatio, W < 720 ? 1.5 : 2))
    gl.setSize(W, H)
    Object.assign(camera, { left: -W / 2, right: W / 2, top: H / 2, bottom: -H / 2 })
    camera.updateProjectionMatrix()
    renderer.resize(W, H)
    engine.resize()
  }
  size()
  addEventListener('resize', size)
  const lenis = !reduce && fine ? new Lenis({ lerp: 0.128 }) : null
  lenis?.on('scroll', ScrollTrigger.update)
  // in-page links glide; ids the engine doesn't know (the music section) go to the element's own top
  document.addEventListener('click', e => {
    const id = (e.target as Element).closest?.('a[href^="#"]')?.getAttribute('href')?.slice(1)
    const el = id ? document.getElementById(id) : null
    if (!id || !el) return
    e.preventDefault()
    const top = engine.positionOf(id) ?? el.getBoundingClientRect().top + scrollY
    if (lenis) lenis.scrollTo(top)
    else scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' })
  })
  gsap.ticker.add(time => {
    lenis?.raf(time * 1000)
    engine.frame(time)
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
