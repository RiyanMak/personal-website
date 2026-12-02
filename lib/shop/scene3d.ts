// What the shop's two 3D scenes share (three.js): the page's colours, the glass, and the canvas's upkeep.
import * as THREE from 'three'

const MAX_RATIO = 2
const LONGEST = 0.05 // s: the most one frame may cover, so a tab left alone does not jump ahead

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export const mix = (a: THREE.Color, b: THREE.Color, k: number) => a.clone().lerp(b, k)
export const ease = (k: number) => k * k * (3 - 2 * k)

/** The page's colours as it has them now (schematic.css). */
export function pageColours() {
  const css = getComputedStyle(document.documentElement), read = (name: string) => new THREE.Color(css.getPropertyValue(name).trim())
  return { accent: read('--accent'), deep: read('--deep'), line: read('--line'), bg: read('--bg') }
}

/** Glass you can see through: faint in the middle, brighter towards its rim. Its `tint` uniform is its colour. */
export const glass = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { tint: { value: new THREE.Color() } },
  vertexShader: 'varying vec3 n; varying vec3 v; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * normal); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
  fragmentShader: 'uniform vec3 tint; varying vec3 n; varying vec3 v; void main() { float rim = pow(1.0 - abs(dot(normalize(n), normalize(v))), 2.4); gl_FragColor = vec4(tint, 0.05 + rim * 0.6); }',
})

export interface Stage {
  /** Where a mouse pointer is across the screen, in px. `on` is false when there is none. */
  pointer: { x: number; on: boolean }
  /** Draws one frame now. With reduced motion nothing else draws, so call it when the scene has changed. */
  draw(): void
  dispose(): void
}

/**
 * Keeps `scene` drawn on `canvas`, at the canvas's own size. `frame` runs before every draw, with the time and the
 * seconds since the last one, but only while the canvas is on screen and the visitor has not asked for less motion.
 * Throws if the browser gives no WebGL.
 */
export function stage(canvas: HTMLCanvasElement, scene: THREE.Scene, camera: THREE.PerspectiveCamera, frame: (now: number, dt: number) => void): Stage {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, MAX_RATIO))
  const pointer = { x: 0, on: false }
  const draw = () => renderer.render(scene, camera)
  const onMove = (event: PointerEvent) => { if (event.pointerType === 'mouse') { pointer.x = event.clientX; pointer.on = true } }
  const onLeave = () => { pointer.on = false }
  addEventListener('pointermove', onMove, { passive: true })
  document.documentElement.addEventListener('pointerleave', onLeave)

  const sized = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    draw() // a resize clears the canvas
  })
  sized.observe(canvas)

  let last = 0
  const tick = (ms: number) => {
    const now = ms / 1000
    frame(now, last ? Math.min(LONGEST, now - last) : 0)
    last = now
    draw()
  }
  const seen = new IntersectionObserver(([entry]) => {
    last = 0
    renderer.setAnimationLoop(entry.isIntersecting && !calm() ? tick : null)
  })
  seen.observe(canvas)

  return {
    pointer,
    draw,
    dispose() {
      renderer.setAnimationLoop(null)
      sized.disconnect()
      seen.disconnect()
      removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      scene.traverse(object => {
        if (!(object instanceof THREE.Mesh)) return
        object.geometry.dispose()
        for (const material of [object.material].flat()) material.dispose()
      })
      renderer.dispose()
    },
  }
}
