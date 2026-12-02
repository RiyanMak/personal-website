// The capsule machine as a real 3D scene (three.js): a glass globe of loose capsules on a body with a crank and a
// chute. The capsules are simulated (gravity, the globe's wall, each other); a turn stirs them, then one rolls out of
// the chute and opens. Preview only: a throwaway for design/prototypes/shop-glass.
import * as THREE from 'three'

const GLOBE_R = 1, GLOBE_Y = 1 // the globe's radius and the height of its centre
const FLOOR_Y = 0.3 // the top of the body, which the capsules rest on
const BALL = 0.2, COUNT = 24, PRIZE = 0.23
const GRAVITY = -8, BOUNCE = 0.3, DRAG = 0.6 // DRAG is the share of speed left after a second
const STEP = 1 / 120, LONGEST = 0.05 // s: the simulation's step, and the most one frame may cover
const STIR = 0.9, ROLL = 0.55, POP = 0.4 // s: the three parts of a turn
const REST_YAW = -0.42, FOLLOW = 0.4 // rad: where the machine faces, and how far it turns to a pointer
const OPEN = 2 // rad the lid swings back

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const ease = (k: number) => k * k * (3 - 2 * k)

export interface Machine {
  /** Plays one turn and resolves when the capsule has opened. `rare` picks the capsule's colour. */
  turn(rare: boolean): Promise<void>
  /** Reads the page's colours again. */
  recolour(): void
}

interface Ball { mesh: THREE.Group; at: THREE.Vector3; speed: THREE.Vector3 }

/** A two-tone capsule: a lid, and a base that takes `tone`. The lid hangs on a hinge so it can swing open. */
function capsule(radius: number, lid: THREE.Material, base: THREE.Material) {
  const half = (from: number) => new THREE.SphereGeometry(radius, 24, 12, 0, Math.PI * 2, from, Math.PI / 2)
  const hinge = new THREE.Group()
  hinge.position.set(0, 0, -radius)
  const top = new THREE.Mesh(half(0), lid)
  top.position.set(0, 0, radius)
  hinge.add(top)
  const group = new THREE.Group()
  group.add(hinge, new THREE.Mesh(half(Math.PI / 2), base))
  return { group, hinge }
}

export function createMachine(canvas: HTMLCanvasElement): Machine {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2))
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40)
  camera.position.set(0, 1.4, 8)
  camera.lookAt(0, 0.46, 0)

  // ── materials, coloured from the page by recolour() ──
  const body = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.15 })
  const trim = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.1 })
  const hot = new THREE.MeshStandardMaterial({ roughness: 0.35 })
  const dark = new THREE.MeshStandardMaterial({ roughness: 0.9 })
  const pale = new THREE.MeshStandardMaterial({ roughness: 0.3 })
  const mid = new THREE.MeshStandardMaterial({ roughness: 0.3 })
  // glass you can see through: faint in the middle, brighter towards its rim
  const glass = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { tint: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 n; varying vec3 v; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * normal); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform vec3 tint; varying vec3 n; varying vec3 v; void main() { float rim = pow(1.0 - abs(dot(normalize(n), normalize(v))), 2.4); gl_FragColor = vec4(tint, 0.05 + rim * 0.6); }',
  })
  const shine = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.2, depthWrite: false })
  const sun = new THREE.DirectionalLight(0xffffff, 2.4), glow = new THREE.PointLight(0xffffff, 14, 12)
  sun.position.set(2.5, 5, 4)
  glow.position.set(-2.4, 0.6, 2.4)
  scene.add(new THREE.HemisphereLight(0xffffff, 0x202028, 1.5), sun, glow)

  // ── the machine: everything turns together on `rig` ──
  const rig = new THREE.Group()
  rig.rotation.y = REST_YAW
  scene.add(rig)
  const part = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = rig) => {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }
  part(new THREE.CylinderGeometry(0.8, 0.94, 1.5, 48), body, 0, -0.45, 0)
  part(new THREE.CylinderGeometry(1.04, 1.04, 0.1, 48), trim, 0, -1.25, 0) // the foot
  part(new THREE.TorusGeometry(0.76, 0.07, 14, 48), trim, 0, FLOOR_Y, 0).rotation.x = Math.PI / 2 // the collar
  part(new THREE.CylinderGeometry(0.3, 0.36, 0.14, 32), trim, 0, GLOBE_Y + GLOBE_R - 0.02, 0) // the cap
  part(new THREE.SphereGeometry(0.1, 16, 12), hot, 0, GLOBE_Y + GLOBE_R + 0.12, 0)
  part(new THREE.CylinderGeometry(0.66, 0.66, 0.02, 40), dark, 0, FLOOR_Y - 0.01, 0) // the floor the capsules sit on
  part(new THREE.BoxGeometry(0.56, 0.36, 0.12), dark, 0, -0.9, 0.86) // the chute's mouth
  part(new THREE.BoxGeometry(0.66, 0.05, 0.42), trim, 0, -1.1, 1.06) // and its tray
  part(new THREE.BoxGeometry(0.07, 0.24, 0.05), dark, 0.5, -0.2, 0.72) // the coin slot
  const crank = new THREE.Group()
  crank.position.set(0, -0.22, 0.86)
  rig.add(crank)
  part(new THREE.CylinderGeometry(0.27, 0.27, 0.1, 32), trim, 0, 0, 0, crank).rotation.x = Math.PI / 2
  part(new THREE.BoxGeometry(0.13, 0.58, 0.1), hot, 0, 0, 0.09, crank)
  const globe = new THREE.SphereGeometry(GLOBE_R, 48, 32)
  part(globe, glass, 0, GLOBE_Y, 0).renderOrder = 2
  // a streak of light on the glass, up and to the left
  part(new THREE.SphereGeometry(GLOBE_R * 1.004, 24, 12, 3.5, 0.5, 0.75, 0.55), shine, 0, GLOBE_Y, 0).renderOrder = 3

  // ── the loose capsules ──
  const tones = [hot, mid, pale, hot, mid]
  const balls: Ball[] = Array.from({ length: COUNT }, (_, i) => {
    const { group } = capsule(BALL, i % 3 === 2 ? mid : pale, tones[i % tones.length])
    group.rotation.set(i * 1.7, i * 2.3, i * 0.9)
    rig.add(group)
    const turn = i * 2.4, out = 0.18 + (i % 5) * 0.09
    return { mesh: group, at: new THREE.Vector3(Math.cos(turn) * out, FLOOR_Y + BALL + i * 0.05, Math.sin(turn) * out), speed: new THREE.Vector3() }
  })
  const centre = new THREE.Vector3(0, GLOBE_Y, 0), gap = new THREE.Vector3()
  let stir = 0 // 0 to 1 while the crank is being turned

  function step(dt: number) {
    const keep = DRAG ** dt
    for (const ball of balls) {
      ball.speed.y += GRAVITY * dt
      // a turn of the crank sweeps them round the globe and tosses them up
      if (stir > 0) ball.speed.add(gap.set(-ball.at.z, 0.9 + Math.random() * 1.6, ball.at.x).multiplyScalar(stir * 26 * dt))
      ball.speed.multiplyScalar(keep)
      ball.at.addScaledVector(ball.speed, dt)
      if (ball.at.y < FLOOR_Y + BALL) {
        ball.at.y = FLOOR_Y + BALL
        if (ball.speed.y < 0) ball.speed.y *= -BOUNCE
      }
      const reach = gap.subVectors(ball.at, centre).length(), most = GLOBE_R - BALL
      if (reach > most) {
        gap.divideScalar(reach)
        ball.at.copy(centre).addScaledVector(gap, most)
        const into = ball.speed.dot(gap)
        if (into > 0) ball.speed.addScaledVector(gap, -(1 + BOUNCE) * into)
      }
    }
    for (let i = 0; i < balls.length; i++) {
      for (let j = i + 1; j < balls.length; j++) {
        const a = balls[i], b = balls[j], apart = gap.subVectors(b.at, a.at).length()
        if (apart >= BALL * 2 || apart === 0) continue
        gap.divideScalar(apart)
        const push = (BALL * 2 - apart) / 2, closing = b.speed.dot(gap) - a.speed.dot(gap)
        a.at.addScaledVector(gap, -push)
        b.at.addScaledVector(gap, push)
        if (closing < 0) {
          a.speed.addScaledVector(gap, closing * (1 + BOUNCE) / 2)
          b.speed.addScaledVector(gap, -closing * (1 + BOUNCE) / 2)
        }
      }
    }
    for (const ball of balls) {
      ball.mesh.position.copy(ball.at)
      ball.mesh.rotation.x += ball.speed.z * dt / BALL // rolls the way it is moving
      ball.mesh.rotation.z -= ball.speed.x * dt / BALL
    }
  }
  for (let i = 0; i < 4 / STEP; i++) step(STEP) // let the pile settle before it is first seen

  // ── the capsule that comes out ──
  const prizeBase = new THREE.MeshStandardMaterial({ roughness: 0.3 })
  const prize = capsule(PRIZE, pale, prizeBase)
  prize.group.visible = false
  rig.add(prize.group)
  const IN = new THREE.Vector3(0, -0.86, 0.74), OUT = new THREE.Vector3(0, -1.075 + PRIZE, 1.14)
  let rare = false, began = 0, done: (() => void) | null = null

  function showPrize(rolled: number, opened: number) {
    prize.group.visible = true
    prize.group.position.lerpVectors(IN, OUT, ease(rolled))
    prize.group.scale.setScalar(0.7 + 0.3 * rolled)
    prize.group.rotation.x = (1 - ease(rolled)) * -Math.PI * 2
    prize.hinge.rotation.x = -ease(opened) * OPEN
  }

  // ── colours ──
  const mix = (a: THREE.Color, b: THREE.Color, k: number) => a.clone().lerp(b, k)
  function recolour() {
    const css = getComputedStyle(document.documentElement), read = (name: string) => new THREE.Color(css.getPropertyValue(name).trim())
    const accent = read('--accent'), deep = read('--deep'), line = read('--line'), bg = read('--bg')
    body.color = mix(deep, line, 0.16)
    trim.color = line
    hot.color = accent
    dark.color = mix(bg, new THREE.Color(0x000000), 0.4)
    pale.color = line
    mid.color = mix(accent, line, 0.55)
    prizeBase.color = rare ? accent : mix(deep, line, 0.5)
    glass.uniforms.tint.value = mix(line, accent, 0.18)
    glow.color = accent
    if (calm()) renderer.render(scene, camera)
  }

  // ── size, pointer and the loop ──
  const look = { x: 0, on: false }
  addEventListener('pointermove', event => { if (event.pointerType === 'mouse') { look.x = event.clientX; look.on = true } }, { passive: true })
  document.documentElement.addEventListener('pointerleave', () => { look.on = false })
  new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    if (calm()) renderer.render(scene, camera)
  }).observe(canvas)

  let last = 0, owed = 0
  function frame(ms: number) {
    const now = ms / 1000, dt = last ? Math.min(LONGEST, now - last) : 0
    last = now
    if (done) {
      const t = now - began
      stir = t < STIR ? Math.sin((t / STIR) * Math.PI) : 0
      crank.rotation.z = -ease(Math.min(1, t / STIR)) * Math.PI * 2
      if (t >= STIR) showPrize(Math.min(1, (t - STIR) / ROLL), Math.max(0, Math.min(1, (t - STIR - ROLL) / POP)))
      if (t >= STIR + ROLL + POP) { done(); done = null }
    }
    for (owed += dt; owed >= STEP; owed -= STEP) step(STEP)
    const box = canvas.getBoundingClientRect()
    const want = REST_YAW + (look.on ? Math.max(-1, Math.min(1, (look.x - box.left - box.width / 2) / 600)) * FOLLOW : Math.sin(now * 0.5) * 0.12)
    rig.rotation.y += (want - rig.rotation.y) * 0.06
    renderer.render(scene, camera)
  }
  // only while it is on screen
  new IntersectionObserver(([entry]) => {
    last = 0
    renderer.setAnimationLoop(entry.isIntersecting && !calm() ? frame : null)
  }).observe(canvas)

  recolour()
  return {
    recolour,
    turn(isRare) {
      rare = isRare
      prize.group.visible = false
      recolour()
      if (calm()) { // no motion: the capsule is simply there, open
        showPrize(1, 1)
        renderer.render(scene, camera)
        return Promise.resolve()
      }
      began = performance.now() / 1000
      return new Promise<void>(resolve => { done = resolve })
    },
  }
}
