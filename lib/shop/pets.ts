// Every avatar canvas on the page, painted by one loop. An avatar sways on its own, turns to face a mouse pointer and
// spins once when it is put on. Under reduced motion there is no loop: each is drawn once, standing still.
import { build, lagOf } from './avatars'
import { paint } from './draw'
import { act, type Mood } from './mood'

const REST = { yaw: -0.5, pitch: -0.24 } // the pose when nothing moves
export const STILL_AT = 1.2 // the moment of its animation an avatar is frozen at
const SPIN = 0.9 // seconds one spin takes
const MAX_RATIO = 2
const TURN = Math.PI * 2
const GAZE = 2.6 // seconds an avatar keeps looking at what it was shown
const LONGEST = 0.1 // seconds: a frame after a pause counts as no longer than this

interface Pet {
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
  id: () => string
  painted?: () => void
  /** What the page is telling it. An avatar without one just runs its own animation. */
  mood?: () => Mood
  /** Its own time, for one with a mood: its trait speeds this up, slows it or turns it back. */
  clock: number
  // where it is turned to now, eased a little towards where it wants to be on every frame
  yaw: number
  pitch: number
}

const pets = new Set<Pet>()
const look = { x: 0, y: 0, on: false }
const gaze = { x: 0, y: 0, until: 0 }
let raf = 0, last = 0, spun = { id: '', at: -SPIN }

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const accent = () => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()
const clamp = (v: number) => Math.max(-1, Math.min(1, v))

/** `dt` is the seconds since the last frame. Standing still, there is no last frame and it is 0. */
function show(pet: Pet, time: number, dt: number, colour: string, still: boolean) {
  const { canvas, ctx } = pet, box = canvas.getBoundingClientRect()
  if (!box.width || box.bottom < 0 || box.top > innerHeight) return
  const size = Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, MAX_RATIO))
  if (!size) return
  if (canvas.width !== size || canvas.height !== size) canvas.width = canvas.height = size // both: a new canvas is 300 by 150
  const id = pet.id(), does = pet.mood ? act(id, pet.mood()) : null
  let { yaw, pitch } = REST
  if (!still) {
    if (does) pet.clock += dt * does.rate
    // something it was shown comes before the pointer
    const eye = time < gaze.until ? gaze : look.on ? look : null
    const t = time + lagOf(id), sway = Math.sin(t * 0.9) * (eye ? 0.2 : 0.55)
    const turn = eye ? clamp((eye.x - box.left - box.width / 2) / 420) * 0.6 : 0
    const nod = eye ? clamp((box.top + box.height / 2 - eye.y) / 420) * 0.4 : 0
    pet.yaw += (turn + sway - pet.yaw) * 0.1
    pet.pitch += (nod - 0.2 + Math.sin(t * 0.6) * 0.08 - pet.pitch) * 0.1
    const left = id === spun.id ? Math.max(0, 1 - (time - spun.at) / SPIN) : 0
    yaw = pet.yaw + TURN * left ** 3
    pitch = pet.pitch
  }
  paint(ctx, size, build(id, does && !still ? pet.clock : time, colour, does?.lit), yaw, pitch)
  pet.painted?.()
}

const onMove = (event: PointerEvent) => { if (event.pointerType === 'mouse') { look.x = event.clientX; look.y = event.clientY; look.on = true } }
const onLeave = () => { look.on = false }

function frame(ms: number) {
  const colour = accent(), now = ms / 1000, dt = last ? Math.min(LONGEST, now - last) : 0
  last = now
  pets.forEach(pet => show(pet, now, dt, colour, false))
  raf = requestAnimationFrame(frame)
}

/** Draws every avatar again where they stand still. Call it when what they show has changed. With motion on, the loop does it anyway. */
export function repaintPets() {
  if (!calm()) return
  const colour = accent()
  pets.forEach(pet => show(pet, STILL_AT, 0, colour, true))
}

/** Turns every avatar towards a point on screen, in px, for a moment. A mouse pointer gets them back afterwards. */
export function lookAt(x: number, y: number) {
  gaze.x = x
  gaze.y = y
  gaze.until = performance.now() / 1000 + GAZE
}

/**
 * Keeps `canvas` painted with whichever avatar `id` names. `painted` is called after every repaint, and `mood` is asked
 * on every frame what the page is telling the avatar (see mood.ts). Returns how to stop.
 */
export function watchPet(canvas: HTMLCanvasElement, id: () => string, painted?: () => void, mood?: () => Mood) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return () => {}
  const pet: Pet = { canvas, ctx, id, painted, mood, clock: 0, ...REST }
  pets.add(pet)
  if (calm()) show(pet, STILL_AT, 0, accent(), true)
  else if (pets.size === 1) {
    addEventListener('pointermove', onMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
    raf = requestAnimationFrame(frame)
  }
  return () => {
    pets.delete(pet)
    if (pets.size > 0) return
    cancelAnimationFrame(raf)
    last = 0
    removeEventListener('pointermove', onMove)
    document.documentElement.removeEventListener('pointerleave', onLeave)
  }
}

/** One full turn for every canvas showing this avatar. */
export function spinPet(id: string) {
  spun = { id, at: performance.now() / 1000 }
}
