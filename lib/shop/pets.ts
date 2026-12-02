// Every avatar canvas on the page, painted by one loop. An avatar sways on its own, turns to face a mouse pointer and
// spins once when it is put on. Under reduced motion there is no loop: each is drawn once, standing still.
import { build, lagOf } from './avatars'
import { paint } from './draw'

const REST = { yaw: -0.5, pitch: -0.24 } // the pose when nothing moves
const STILL_AT = 1.2 // the moment of its animation an avatar is frozen at
const SPIN = 0.9 // seconds one spin takes
const MAX_RATIO = 2
const TURN = Math.PI * 2

interface Pet {
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
  id: () => string
  painted?: () => void
  // where it is turned to now, eased a little towards where it wants to be on every frame
  yaw: number
  pitch: number
}

const pets = new Set<Pet>()
const look = { x: 0, y: 0, on: false }
let raf = 0, spun = { id: '', at: -SPIN }

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const accent = () => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()
const clamp = (v: number) => Math.max(-1, Math.min(1, v))

function show(pet: Pet, time: number, colour: string, still: boolean) {
  const { canvas, ctx } = pet, box = canvas.getBoundingClientRect()
  if (!box.width || box.bottom < 0 || box.top > innerHeight) return
  const size = Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, MAX_RATIO))
  if (!size) return
  if (canvas.width !== size) canvas.width = canvas.height = size
  const id = pet.id()
  let { yaw, pitch } = REST
  if (!still) {
    const t = time + lagOf(id), sway = Math.sin(t * 0.9) * (look.on ? 0.2 : 0.55)
    const turn = look.on ? clamp((look.x - box.left - box.width / 2) / 420) * 0.6 : 0
    const nod = look.on ? clamp((box.top + box.height / 2 - look.y) / 420) * 0.4 : 0
    pet.yaw += (turn + sway - pet.yaw) * 0.1
    pet.pitch += (nod - 0.2 + Math.sin(t * 0.6) * 0.08 - pet.pitch) * 0.1
    const left = id === spun.id ? Math.max(0, 1 - (time - spun.at) / SPIN) : 0
    yaw = pet.yaw + TURN * left ** 3
    pitch = pet.pitch
  }
  paint(ctx, size, build(id, time, colour), yaw, pitch)
  pet.painted?.()
}

const onMove = (event: PointerEvent) => { if (event.pointerType === 'mouse') { look.x = event.clientX; look.y = event.clientY; look.on = true } }
const onLeave = () => { look.on = false }

function frame(ms: number) {
  const colour = accent()
  pets.forEach(pet => show(pet, ms / 1000, colour, false))
  raf = requestAnimationFrame(frame)
}

/** Draws every avatar again where they stand still. Call it when what they show has changed. With motion on, the loop does it anyway. */
export function repaintPets() {
  if (!calm()) return
  const colour = accent()
  pets.forEach(pet => show(pet, STILL_AT, colour, true))
}

/** Keeps `canvas` painted with whichever avatar `id` names. `painted` is called after every repaint. Returns how to stop. */
export function watchPet(canvas: HTMLCanvasElement, id: () => string, painted?: () => void) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return () => {}
  const pet: Pet = { canvas, ctx, id, painted, ...REST }
  pets.add(pet)
  if (calm()) show(pet, STILL_AT, accent(), true)
  else if (pets.size === 1) {
    addEventListener('pointermove', onMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
    raf = requestAnimationFrame(frame)
  }
  return () => {
    pets.delete(pet)
    if (pets.size > 0) return
    cancelAnimationFrame(raf)
    removeEventListener('pointermove', onMove)
    document.documentElement.removeEventListener('pointerleave', onLeave)
  }
}

/** One full turn for every canvas showing this avatar. */
export function spinPet(id: string) {
  spun = { id, at: performance.now() / 1000 }
}
