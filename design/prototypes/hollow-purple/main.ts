// Preview only. Boots the stage, plays the chosen film from the scroll position, and runs the page's few controls.
// Build: esbuild main.ts --bundle --minify --format=iife --tsconfig=<repo>/tsconfig.json --outfile=<out>/app.js,
// then publish index.html and app.js together. check.mjs in this folder looks the built page over.
import Lenis from 'lenis'
import { $, $$ } from '../../../lib/schematic/dom'
import { clamp, setLive, setViewport } from '../../../lib/schematic/kit'
import type { View } from '../../../lib/schematic/stop-runtime'
import { FILMS, type Film } from './films'
import { createStage, type Orb } from './stage'

const root = document.documentElement
/** How long the page takes to scroll itself from top to bottom. */
const PLAY_SECONDS = 26
/** How long the page waits for its font before it starts with the system's instead. */
const FONT_WAIT_MS = 2500

async function start() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const fine = matchMedia('(pointer: fine)').matches
  // without the font the type falls back to the system's, and the preview still runs
  const fonts = Promise.all(['500', '800'].map(weight => document.fonts.load(`${weight} 100px Archivo`))).catch(() => undefined)
  const inTime = await Promise.race([fonts.then(() => true), new Promise<boolean>(done => setTimeout(done, FONT_WAIT_MS, false))])
  const stage = createStage($('#stage'))
  stage.palette()
  setLive(!reduce)
  const lenis = !reduce && fine ? new Lenis({ lerp: 0.128 }) : null // the site's own scroll feel
  const caption = $('#caption'), gap = $('#gap'), rule = $('#rule'), play = $<HTMLButtonElement>('#play')
  const tags = { blue: $('#tag-blue'), red: $('#tag-red'), purple: $('#tag-purple') }

  const pointer = { x: 0, y: 0 } // eased every frame towards `aim`
  let aim = { x: 0, y: 0 }
  let seen = false // whether a mouse has moved yet; until then, and on touch screens, the pointer rests where `build` puts it
  let view: View = { W: 1, H: 1, phone: false, motion: true, par: { x: 0, y: 0 }, mouse: { x: 0, y: 0, on: false } }
  let film: Film = FILMS[0]
  let frame: ReturnType<Film['build']> | null = null
  let beat = -1
  let playing = false
  let playhead = 0
  let wrote = 0 // where Play last left the page
  let last = 0
  let frames = 0

  const range = () => Math.max(1, root.scrollHeight - innerHeight)
  const jump = (y: number) => (lenis ? lenis.scrollTo(y, { immediate: true }) : scrollTo(0, y))

  function build() {
    const W = root.clientWidth, H = innerHeight
    view = { W, H, phone: W < 720, motion: true, par: { x: 0, y: 0 }, mouse: { x: 0, y: 0, on: false } }
    frame = null
    if (!W || !H) return // a hidden frame has no size; the resize that shows it builds again
    setViewport(W, H)
    stage.size(W, H)
    stage.a.clear()
    stage.b.clear()
    if (!seen) {
      aim = { x: W * 0.6, y: H * 0.5 }
      Object.assign(pointer, aim)
    }
    frame = film.build({ view, dpr: stage.dpr(), a: stage.a, b: stage.b, pointer, carve: stage.carve })
  }

  function setPlaying(on: boolean) {
    playing = on
    playhead = scrollY >= range() - 2 ? 0 : scrollY // from the end, it starts over
    wrote = scrollY
    play.classList.toggle('on', on)
    play.textContent = on ? 'Pause' : 'Play'
  }

  function choose() {
    film = FILMS.find(f => f.id === location.hash.slice(1)) ?? FILMS[0]
    $('#track').style.height = `${(film.screens + 1) * 100}vh`
    for (const link of $$('.pick a')) link.setAttribute('aria-current', String(link.getAttribute('href') === `#${film.id}`))
    jump(0)
    setPlaying(false)
    beat = -1
    build()
  }

  // a technique's name, pinned to the right of it: above, or below so that two close together do not share a line
  const label = (el: HTMLElement, at: Orb, on: boolean, below = false) => {
    const show = on && at.x > 0 && at.x < view.W
    el.style.opacity = show ? '1' : '0'
    if (show) el.style.transform = `translate3d(${clamp(at.x + at.r * 0.72 + 8, 8, view.W - 150).toFixed(1)}px,${Math.max(8, at.y + (below ? at.r * 0.72 + 10 : -at.r * 0.72 - 24)).toFixed(1)}px,0)`
  }

  function tick(ms: number) {
    requestAnimationFrame(tick)
    frames++
    const now = ms / 1000, dt = Math.min(0.05, now - last)
    last = now
    lenis?.raf(ms)
    if (!frame) return
    if (playing && Math.abs(scrollY - wrote) > 3) setPlaying(false) // the reader moved the page, by the scrollbar say: it is theirs again
    if (playing) {
      playhead = Math.min(range(), playhead + (dt * range()) / PLAY_SECONDS)
      jump(playhead)
      wrote = scrollY
      if (playhead >= range()) setPlaying(false)
    }
    const p = clamp(scrollY / range()), ease = 1 - Math.exp(-dt * 14)
    pointer.x += (aim.x - pointer.x) * ease
    pointer.y += (aim.y - pointer.y) * ease
    const t = reduce ? 0 : now // reduced motion: nothing moves on its own, only with the scroll
    const shot = frame(p, t, now)
    stage.render(shot, t, reduce)

    label(tags.blue, shot.blue, shot.say.blue)
    label(tags.red, shot.red, shot.say.red, true)
    label(tags.purple, shot.hole, shot.say.purple)
    gap.style.opacity = rule.style.opacity = shot.gap === null ? '0' : '1'
    if (shot.gap !== null) {
      const from = shot.blue.x + shot.blue.r + 10, to = shot.red.x - shot.red.r - 10, text = `${Math.round(shot.gap)} px apart`
      rule.style.transform = `translate3d(${from.toFixed(1)}px,${shot.blue.y.toFixed(1)}px,0) scaleX(${Math.max(0, to - from).toFixed(1)})`
      gap.style.transform = `translate3d(${((from + to) / 2).toFixed(1)}px,${(shot.blue.y - shot.blue.r - 30).toFixed(1)}px,0) translateX(-50%)`
      if (gap.textContent !== text) gap.textContent = text
    }
    const next = film.beats.filter(([from]) => p >= from).length - 1
    if (next !== beat) {
      beat = next
      caption.textContent = (reduce && film.beats[next][2]) || film.beats[next][1]
    }
  }

  addEventListener('hashchange', choose)
  // a phone's address bar changes the height as it hides; that is not worth rebuilding the type for
  addEventListener('resize', () => { if (root.clientWidth !== view.W || Math.abs(innerHeight - view.H) > (fine ? 0 : 120)) build() })
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return
    seen = true
    aim = { x: e.clientX, y: e.clientY }
  })
  play.addEventListener('click', () => setPlaying(!playing))
  // the reader's own scrolling takes the page back from Play
  for (const type of ['wheel', 'touchstart', 'keydown'] as const) addEventListener(type, e => { if (playing && e.target !== play) setPlaying(false) }, { passive: true })
  for (const button of $$<HTMLButtonElement>('.tones button')) {
    button.addEventListener('click', () => {
      root.dataset.accent = button.value
      for (const other of $$('.tones button')) other.setAttribute('aria-pressed', String(other === button))
      stage.palette()
    })
  }
  // for check.mjs
  Object.assign(window, { __hp: () => ({ film: film.id, p: clamp(scrollY / range()), lines: stage.a.lines.stats().count, frames }) })

  choose()
  if (!inTime) void fonts.then(build) // the font came late: paint the type again with it
  requestAnimationFrame(tick)
}

start().catch(error => {
  console.error('The preview could not start.', error)
  $('#caption').textContent = 'This preview needs WebGL 2, and this browser did not give it one.'
})
