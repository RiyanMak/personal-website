// A throwaway preview of two ideas for the shop avatars: the one in the corner reacts to the page, and each avatar has
// one thing it cares about. It draws with the site's own code on a stand-in page with no 3D. Nothing here ships.
// Build, from the repo root, with the project's own TypeScript:
//   node_modules/.bin/tsc design/prototypes/avatar-reactions/main.ts --outDir <out> --rootDir . --target es2022 --module es2022 --moduleResolution bundler --skipLibCheck --strict
// Then, in every .js under <out>, add ".js" to the relative imports and blank the email in lib/schematic/content.js,
// and publish them beside index.html at the same paths.
import { STOPS } from '../../../lib/schematic/content'
import { AVATARS, START_COINS } from '../../../lib/shop/catalog'
import { build, lagOf } from '../../../lib/shop/avatars'
import { paint } from '../../../lib/shop/draw'
import { explore } from '../../../lib/shop/explore'

/** What the page tells the avatar. The site already has every one of these (see Earner.tsx, dom.ts, useListening). */
interface Signals {
  avatar: string
  /** The section at the middle of the screen, once the reader has settled on it. */
  stop: string
  eyes: boolean
  playing: boolean
  /** Scroll speed, 0 to 1. */
  speed: number
  /** 1 scrolling down, -1 up. */
  dir: number
  paid: Set<string>
  paidAt: number
}

interface Trait {
  what: string
  /** How fast the avatar's own animation runs. 1 is normal. */
  rate?: (s: Signals, now: number) => number
  /** Picks the moment of its animation to show, for an avatar whose drawing switches on the clock. */
  warp?: (clock: number, s: Signals) => number
}

const FAST = 3500 // px a second that counts as full speed
const GLITCH_AT = 0.4
const STOP_IDS = STOPS.map(stop => stop.id as string)

// shortcut: these bend the clock handed to build(), because the drawings read nothing but time. The real version
// should pass the signal into avatars.ts instead.
const TRAITS: Record<string, Trait> = {
  byte: { what: 'Its antenna races while the stop on screen still has coins to pay.', rate: s => (STOP_IDS.includes(s.stop) && !s.paid.has(s.stop) ? 3 : 1) },
  matcha: { what: 'Steams harder at Off duty, where the matcha photos are.', rate: s => (s.stop === 'offduty' ? 2.4 : 1) },
  onigiri: { what: 'Hops faster the faster you scroll.', rate: s => 1 + s.speed * 2.5 },
  boombox: { what: 'Plays only while a song is on. Open “On repeat” and it names the song.', rate: s => (s.playing ? 1 : 0) },
  ember: { what: 'Burns hotter at Ares, the fire drill.', rate: s => (s.stop === 'ares' ? 2.6 : 1) },
  // 0.4 s of every 2.6 is its glitch: a fast scroll holds it there
  static: { what: 'Glitches when you scroll fast.', warp: (c, s) => (s.speed > GLITCH_AT ? Math.floor(c / 2.6) * 2.6 + 2.2 + (c % 0.4) : c) },
  // its band is down for the first 2.8 s of every 5 and up for the rest: each loop below stays inside one of the two
  blindfold: { what: 'Lifts its band only while the Awards eyes are open.', warp: (c, s) => (s.eyes ? 10 / 3 + (c % (5 / 6)) : c % (Math.PI / 2)) },
  cosmo: { what: 'Its sky and moon turn with your scroll, and backwards when you scroll up.', rate: s => 0.4 + s.dir * s.speed * 5 },
  prism: { what: 'Its colours race for a moment whenever coins are paid.', rate: (s, now) => (now - s.paidAt < 3 ? 4 : 1) },
}

// Placeholder lines, for Riyan to rewrite. LINES is what any avatar says on arriving; OWN is where one has its own.
const LINES: Record<string, string> = {
  carerelay: 'Seven agents, one patient. Watch the handoffs.',
  ares: 'See the bait? Do not touch the bait.',
  bsg: 'One message, and the whole room gets it.',
  headai: 'Several answers go in. One comes back.',
  yolo: 'A video frame goes in. One line of words comes out.',
  leading: 'Fifteen officers. I counted.',
  offduty: 'Mumbai, Austin, Dallas. Keep scrolling.',
  awards: 'Stay a moment. Something opens.',
  contact: 'Say hi. I will wait here.',
}
const OWN: Record<string, Record<string, string>> = {
  byte: { headai: 'Several models, one answer. My kind of people.' },
  matcha: { offduty: 'Matcha photos ahead. This stop is mine.' },
  onigiri: { offduty: 'Food is on this one. I checked.' },
  boombox: { offduty: 'Music is on this one. Turn it up.' },
  ember: { ares: 'A fire drill? I am the fire.' },
  static: { bsg: 'Live sockets. I can f-feel them.' },
  blindfold: { awards: 'Eyes, here? The band stays on.' },
  cosmo: { offduty: 'A globe. Finally, something my size.' },
  prism: { awards: 'First, second, first. Shiny.' },
}
const SONG = { title: 'Nights', artist: 'Frank Ocean' } // a sample: the preview cannot reach Last.fm

const REST = { yaw: -0.5, pitch: -0.24 }, STILL_AT = 1.2, SPIN = 0.9, TURN = Math.PI * 2
const KICK_MAX = 14, KICK_PER_PX = 0.08 // the trot, as in Companion.tsx
const SETTLE = 0.5 // seconds on a section before the avatar speaks about it
const LOOK = 2.6 // seconds it keeps looking at something
const EYE_OPENS = [1.2, 2.4] // seconds on Awards before each eye opens
const SAY_FOR = 4200 // ms
const STUTTER_EVERY = 8

const $ = <T extends HTMLElement>(selector: string) => {
  const el = document.querySelector<T>(selector)
  if (!el) throw new Error(`The preview page has no ${selector}`)
  return el
}
const root = document.documentElement
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp = (v: number) => Math.max(-1, Math.min(1, v))
const esc = (text: string) => text.replace(/[&<>"]/g, ch => `&#${ch.charCodeAt(0)};`)
const seconds = () => performance.now() / 1000

const state: Signals = { avatar: AVATARS[0].id, stop: '', eyes: false, playing: true, speed: 0, dir: 1, paid: new Set(), paidAt: -99 }
let coins = START_COINS

// ── the stand-in page ──
$('#stops').innerHTML = STOPS.map(stop => `
  <section class="stop" id="${stop.id}">
    <div class="copy">
      <h2>${esc(stop.name)}</h2>
      <p class="lede">${esc(stop.lede)}</p>
      ${stop.award ? `<p class="award">${esc(stop.award)}</p>` : ''}
      <ol class="steps">${stop.steps.map(step => `<li>${esc(step)}</li>`).join('')}</ol>
    </div>
    <p class="scene">On the site, the 3D drawing of ${esc(stop.name)} fills this space.</p>
  </section>`).join('')
$('#chips').innerHTML = AVATARS.map(avatar => `<button type="button" class="chip" data-avatar="${avatar.id}" aria-pressed="false"><canvas aria-hidden="true"></canvas>${esc(avatar.name)}</button>`).join('')

const places = [...document.querySelectorAll<HTMLElement>('main > section[id], #stops > section')]
const pal = $('#pal'), palBody = $('#pal-body'), bubble = $('#say'), gain = $('#gain')
const badge = $<HTMLButtonElement>('#badge'), music = $('#music'), playing = $<HTMLInputElement>('#playing')
const eyes = [...document.querySelectorAll<HTMLElement>('.eye')]

// ── what the avatar does ──
const gaze = { x: 0, y: 0, until: 0 }
const mouse = { x: 0, y: 0, on: false }
let sayTimer = 0, spunAt = -SPIN

function say(text: string) {
  bubble.textContent = text
  bubble.classList.add('on')
  clearTimeout(sayTimer)
  sayTimer = window.setTimeout(() => bubble.classList.remove('on'), SAY_FOR)
}
function lookAt(el: Element) {
  const box = el.getBoundingClientRect()
  gaze.x = box.left + box.width / 2
  gaze.y = box.top + box.height / 2
  gaze.until = seconds() + LOOK
}
/** Plays one of the CSS moves on the avatar, from its start even if it is already playing. */
function play(el: HTMLElement, move: string) {
  el.classList.remove('hop', 'flinch', 'rise')
  void el.offsetWidth
  el.classList.add(move)
}

const said = new Set<string>()
function arrive(id: string) {
  state.stop = id
  const line = OWN[state.avatar]?.[id] ?? LINES[id], key = `${state.avatar} ${id}`
  if (!line || said.has(key)) return
  said.add(key)
  say(line)
  const scene = document.querySelector(`#${id} .scene`)
  if (scene) lookAt(scene)
}
function onEyes() {
  lookAt(eyes[0])
  if (state.avatar === 'blindfold') { say('Fine. I will look.'); return }
  play(palBody, 'flinch')
  say('Both eyes. Do not stare.')
}
function pay(id: string) {
  state.paid.add(id)
  state.paidAt = seconds()
  coins += 2
  $('#coins').textContent = String(coins)
  play(palBody, 'hop')
  play(gain, 'rise')
}
function onMusic() {
  lookAt(badge)
  const song = `${SONG.title}, ${SONG.artist}`
  if (state.avatar === 'boombox') say(state.playing ? `My song. ${song}.` : 'Nothing on. I am off shift.')
  else say(state.playing ? `On now: ${song}.` : 'Nothing is on right now.')
}

// ── controls ──
function wear(id: string) {
  state.avatar = id
  spunAt = seconds()
  for (const chip of document.querySelectorAll<HTMLElement>('.chip')) chip.setAttribute('aria-pressed', String(chip.dataset.avatar === id))
  $('#trait').textContent = `${AVATARS.find(avatar => avatar.id === id)?.name}: ${TRAITS[id].what}`
  // the new one has its say about where the reader already is
  if (state.eyes) onEyes()
  else arrive(state.stop)
}
$('#chips').addEventListener('click', event => {
  const id = (event.target as Element).closest<HTMLElement>('.chip')?.dataset.avatar
  if (id) wear(id)
})
$('#swatches').addEventListener('click', event => {
  const accent = (event.target as Element).closest<HTMLElement>('[data-accent]')?.dataset.accent
  if (!accent) return
  root.dataset.accent = accent
  for (const swatch of document.querySelectorAll<HTMLElement>('#swatches button')) swatch.setAttribute('aria-pressed', String(swatch.dataset.accent === accent))
})
badge.addEventListener('click', () => {
  music.hidden = !music.hidden
  badge.setAttribute('aria-expanded', String(!music.hidden))
  if (!music.hidden) onMusic()
})
playing.addEventListener('change', () => {
  state.playing = playing.checked
  $('#song-state').textContent = state.playing ? 'On now' : 'Last played'
  badge.classList.toggle('quiet', !state.playing)
})
addEventListener('pointermove', event => { if (event.pointerType === 'mouse') { mouse.x = event.clientX; mouse.y = event.clientY; mouse.on = true } }, { passive: true })
root.addEventListener('pointerleave', () => { mouse.on = false })

// ── coins for reading a stop to its end, as Earner.tsx pays them ──
const LOOK_EVERY = 0.5
let dwell: Record<string, number> = {}
setInterval(() => {
  if (document.hidden) return
  for (const id of STOP_IDS) {
    if (state.paid.has(id)) continue
    const box = document.getElementById(id)?.getBoundingClientRect()
    if (!box) continue
    const now = explore(dwell[id] ?? 0, box.top, box.bottom, innerHeight, LOOK_EVERY)
    dwell = { ...dwell, [id]: now.dwell }
    if (now.done) pay(id)
  }
}, LOOK_EVERY * 1000)

// ── the loop ──
interface Screen { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D }
const screenOf = (canvas: HTMLCanvasElement): Screen => {
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('This browser cannot draw the avatars')
  return { canvas, ctx }
}
function sized({ canvas }: Screen) {
  const size = Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, 2))
  if (size && canvas.width !== size) canvas.width = canvas.height = size
  return size
}
const palScreen = screenOf($<HTMLCanvasElement>('#pal canvas'))
const thumbs = [...document.querySelectorAll<HTMLElement>('.chip')].map(chip => ({ id: chip.dataset.avatar ?? '', screen: screenOf(chip.querySelector('canvas') as HTMLCanvasElement) }))

const pose = { ...REST }
let last = seconds(), clock = 100, lastY = scrollY, kick = 0, linger = 0, stutterAt = -STUTTER_EVERY
let pending = { id: '', at: 0 }

function frame() {
  const now = seconds(), dt = Math.min(0.1, Math.max(0.001, now - last)), colour = getComputedStyle(root).getPropertyValue('--accent').trim()
  last = now

  // how the reader is scrolling
  const dy = scrollY - lastY
  lastY = scrollY
  state.speed += (Math.min(1, Math.abs(dy) / dt / FAST) - state.speed) * 0.15
  if (dy) state.dir = Math.sign(dy)
  if (!calm) {
    kick = Math.min(KICK_MAX, kick * 0.9 + Math.abs(dy) * KICK_PER_PX)
    pal.style.translate = kick > 0.2 ? `0 ${(-Math.abs(Math.sin(now * 11)) * kick).toFixed(1)}px` : ''
  }

  // where they are
  const here = places.find(el => { const box = el.getBoundingClientRect(); return box.top < innerHeight / 2 && box.bottom > innerHeight / 2 })?.id ?? ''
  if (here !== pending.id) pending = { id: here, at: now }
  else if (here !== state.stop && now - pending.at > SETTLE) arrive(here)
  linger = state.stop === 'awards' && here === 'awards' ? linger + dt : 0
  eyes.forEach((eye, i) => eye.classList.toggle('open', linger > EYE_OPENS[i]))
  const open = linger > EYE_OPENS[1]
  if (open !== state.eyes) { state.eyes = open; if (open) onEyes() }
  if (state.avatar === 'static' && state.speed > GLITCH_AT && now - stutterAt > STUTTER_EVERY) { stutterAt = now; say('T-too f-fast.') }

  // the worn avatar, on its own clock
  const id = state.avatar, trait = TRAITS[id], lag = lagOf(id)
  if (!calm) clock += dt * (trait.rate?.(state, now) ?? 1)
  const time = trait.warp ? trait.warp(calm ? 0 : clock, state) - lag : calm ? STILL_AT : clock
  let { yaw, pitch } = REST
  if (!calm) {
    const box = palScreen.canvas.getBoundingClientRect(), target = now < gaze.until ? gaze : mouse.on ? mouse : null
    const sway = Math.sin((now + lag) * 0.9) * (target ? 0.2 : 0.55)
    const turn = target ? clamp((target.x - box.left - box.width / 2) / 420) * 0.6 : 0
    const nod = target ? clamp((box.top + box.height / 2 - target.y) / 420) * 0.4 : 0
    pose.yaw += (turn + sway - pose.yaw) * 0.1
    pose.pitch += (nod - 0.2 + Math.sin((now + lag) * 0.6) * 0.08 - pose.pitch) * 0.1
    yaw = pose.yaw + TURN * Math.max(0, 1 - (now - spunAt) / SPIN) ** 3
    pitch = pose.pitch
  }
  const size = sized(palScreen)
  if (size) paint(palScreen.ctx, size, build(id, time, colour), yaw, pitch)

  // the row of avatars to pick from: no traits, just their own animation
  for (const thumb of thumbs) {
    const px = sized(thumb.screen)
    if (px) paint(thumb.screen.ctx, px, build(thumb.id, calm ? STILL_AT : now, colour), REST.yaw + (calm ? 0 : Math.sin(now * 0.9 + lagOf(thumb.id)) * 0.3), REST.pitch)
  }
  requestAnimationFrame(frame)
}

wear(state.avatar)
spunAt = -SPIN
requestAnimationFrame(frame)
