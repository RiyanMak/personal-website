// One frame of the page: where the scroll is, what colour the background is, and what gets drawn.
// Ported from the frame function in design/prototypes/schematic.html. Scrolling itself belongs to Lenis.

import { createCards } from './cards'
import { $, $$, docTop } from './dom'
import { createEntrance } from './entrance'
import { HUB_D, HUB_R, createHub } from './hub'
import { RAD, clamp, discard, eInOut, eOut, flush, lerp, seg, setCam, setLight, setLive, setTorch, setViewport, sm } from './kit'
import type { Renderer, Rgb } from './renderer'
import { createStops, type View } from './stop-runtime'
import { SCENES } from './stops'
import { deckWires, joins, type Entry } from './wires'

export interface EngineOptions { reduce: boolean; fine: boolean }
export interface Engine {
  frame(t: number): void
  measure(): void
  /** Re-measures when the layout really changed, keeping the reader where they were. */
  resize(): void
  /** Where an in-page link should scroll to, or null if there is no such element. */
  positionOf(id: string): number | null
  destroy(): void
}

const BLACK: Rgb = [0, 0, 0]
const mix = (a: Rgb, b: Rgb, k: number): Rgb => [Math.round(lerp(a[0], b[0], k)), Math.round(lerp(a[1], b[1], k)), Math.round(lerp(a[2], b[2], k))]
const hex = (value: string): Rgb => {
  const n = parseInt(value.trim().slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function createEngine(renderer: Renderer, { reduce, fine }: EngineOptions): Engine {
  const motion = !reduce
  setLive(motion)
  discard()
  const root = document.documentElement
  const name = $('#name'), lines = $$('.ln > span'), heroFoot = $('#hero-foot'), hubTagBox = $('#hub-tags')
  const deckSec = $('#skills'), contact = $('#contact'), bar = $('.bar'), awardsSec = $('#awards')
  let aTop = 0, aLen = 1
  const hub = createHub()
  const deckTitle = $('#skills .fxw')
  // the card moves exist only when motion is allowed; otherwise CSS lays the cards out face up
  const cards = motion ? createCards(deckSec) : null
  const nextIn: Entry = { x: 0, y: 0, a: 0 }
  const stops = createStops(SCENES)
  const stopHeads = stops.list.map(s => $('h2', s.sec))
  let headScale = ''
  const entrance = createEntrance()
  const view: View = { W: 1, H: 1, phone: false, motion, par: { x: 0, y: 0 }, mouse: { x: 0, y: 0, on: false } }

  const colors = { line: BLACK, accent: BLACK, deep: BLACK }
  const readColors = () => {
    const css = getComputedStyle(root)
    colors.line = hex(css.getPropertyValue('--line'))
    colors.accent = hex(css.getPropertyValue('--accent'))
    colors.deep = hex(css.getPropertyValue('--deep'))
  }
  readColors()

  const mouse = { x: 0, y: 0, on: false }
  const par = { x: 0, y: 0 }
  // the purple cursor trails the mouse a touch, and swells and fades as it arrives and leaves
  const lens = { x: 0, y: 0, strength: 0 }
  const follow = (dt: number) => {
    if (mouse.on) {
      const k = lens.strength < 0.02 ? 1 : 1 - Math.exp(-dt * 18)
      lens.x = lerp(lens.x, mouse.x, k)
      lens.y = lerp(lens.y, mouse.y, k)
    }
    lens.strength = lerp(lens.strength, mouse.on ? 1 : 0, 1 - Math.exp(-dt * 8))
    renderer.setLens(lens.x, lens.y, lens.strength < 0.005 ? 0 : lens.strength)
  }
  const onMove = (e: PointerEvent) => { if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true } }
  const onLeave = () => { mouse.on = false }

  let W = 1, H = 1, phone = false, T = 0, last = 0, sv = 0, lastY = scrollY, settled = !motion, barColour = ''
  let hubY = 0, dTop = 0, dLen = 1, dBot = 0, kTop = 1e9, alive = true, titleKey = '', measured = false
  // where the reader is, in terms that survive a new layout: a stop or the card section, and how far through it
  let reading: { id: string; q: number } | null = null
  // true while the layout on screen is the one that was measured (small height changes are mobile toolbars)
  const settledLayout = () => root.clientWidth === W && Math.abs(innerHeight - H) <= 90

  function measure() {
    W = root.clientWidth
    H = innerHeight
    phone = W < 720
    setViewport(W, H)
    root.style.setProperty('--vh', `${H}px`)
    hub.setPhone(phone)
    // the model sits just under the name, however tall the name came out on this screen
    const nameBottom = name.getBoundingClientRect().bottom + scrollY
    const ry = ((HUB_R * (H / 2)) / Math.tan(16 * RAD) / HUB_D) * Math.sin(24 * RAD)
    hubY = phone ? (nameBottom + H - 150) / 2 + 20 : clamp(nameBottom + ry + 78, H * 0.6, H * 0.72)
    dTop = docTop(deckSec)
    dLen = Math.max(1, deckSec.offsetHeight - H)
    dBot = dTop + deckSec.offsetHeight
    kTop = docTop(contact)
    aTop = docTop(awardsSec)
    aLen = Math.max(1, awardsSec.offsetHeight)
    cards?.layout(W, H, phone, dLen)
    Object.assign(view, { W, H, phone, par, mouse })
    stops.measure(H, phone)
    titleKey = ''
    measured = true
  }

  function remember(y: number, p: number) {
    if (!settledLayout()) return
    if (y >= dTop && y <= dTop + dLen) { reading = { id: 'skills', q: p }; return }
    const stop = stops.list.find(s => y >= s.top && y <= s.top + s.len)
    if (stop) { reading = { id: stop.def.id, q: (y - stop.top) / stop.len }; return }
    // Awards is not a stop: the reader is there when it covers the middle of the screen
    const middle = (y + H / 2 - aTop) / aLen
    reading = middle >= 0 && middle < 1 ? { id: 'awards', q: (y - aTop) / aLen } : null
  }

  function restore(place: { id: string; q: number }) {
    if (place.id === 'awards') { scrollTo(0, aTop + place.q * aLen); return }
    const stop = stops.list.find(s => s.def.id === place.id)
    scrollTo(0, stop ? stop.top + place.q * stop.len : dTop + place.q * dLen)
  }

  // The name leaves line by line as the page starts to move.
  function landing(y: number, stretch: number) {
    const k = seg(y, 0, 0.62 * H)
    lines.forEach((el, i) => {
      el.style.transform = `translate3d(0,${(-118 * eInOut(seg(k, i * 0.14, 0.72 + i * 0.28))).toFixed(1)}%,0) scale(1,${stretch.toFixed(3)})`
    })
    heroFoot.style.opacity = (1 - seg(y, 0.03 * H, 0.3 * H)).toFixed(2)
  }

  // "What I'm good at": an outline that grows through the dive, fills in, and gives way to the cards.
  function title(y: number, p: number, bg: Rgb, stretch: number, K: number) {
    const tp = seg(p, 0, 0.22 * K), s = 0.7 + 3.6 * tp ** 2.4, fill = sm(seg(y, dTop - 0.3 * H, dTop + 0.1 * dLen))
    const key = s.toFixed(3) + (s * stretch).toFixed(3) + fill.toFixed(2) + bg.join()
    if (tp < 1 && key !== titleKey) {
      titleKey = key
      deckTitle.style.transform = `translate3d(0,-50%,0) scale(${s.toFixed(3)},${(s * stretch).toFixed(3)})`
      deckTitle.style.color = `rgb(${mix(bg, colors.line, fill)})`
    }
    deckTitle.style.opacity = (1 - seg(tp, 0.72, 1)).toFixed(2)
  }

  function drawDeckWires(y: number, p: number) {
    const first = stops.list[0]
    if (!cards || y <= dTop - H || y >= (first ? first.top + 0.6 * first.len : kTop)) return
    const off = y < dTop ? dTop - y : y > dTop + dLen ? dTop + dLen - y : 0
    deckWires(p, off, T, { W, H, phone, ch: cards.height, K: cards.K, flipAt: cards.flipAt, cards: cards.positions() }, nextIn)
  }

  function drawHubLayer(u: number, p: number, hubAlpha: number, labelOpacity: number) {
    const grow = motion ? eOut(clamp((T - 0.15) / 2.2)) : 1
    const d = sm(u), e = eInOut(u), calm = 1 - d
    const az = (lerp(-24, 36, e) + 26 * p) * RAD + (motion ? Math.sin(T * 0.42) * 4 * RAD * calm : 0) + par.x * 0.07 * calm
    const el = lerp(24, 89.9, e) * RAD - par.y * 0.035 * calm
    const start = phone ? 70 : HUB_D
    const dist = start * Math.pow((phone ? 15 : 9.5) / start, e) * lerp(1, 0.64, p)
    setCam(0, lerp(0.55, 0, d), 0, az, el, dist, lerp(W * (phone ? 0.5 : 0.62), W / 2, d), lerp(hubY, H * 0.52, d))
    setLight(0, 0, 64 * (0.2 + 0.8 * grow), 0)
    const pointing = mouse.on && u < 0.5
    if (pointing) setTorch(mouse.x, mouse.y)
    hub.draw(grow, T, labelOpacity, pointing ? hub.pick() : -1)
    flush(hubAlpha, renderer)
    hub.dial(u < 0.6 ? hubAlpha * grow * (1 - seg(u, 0.3, 0.6)) : 0)
    setTorch(null)
  }

  function frame(t: number) {
    const elapsed = t - last
    const dt = clamp(elapsed, 0.001, 0.05)
    last = t
    // the entrance has the screen to itself; the page's own clock, and the model growing in, wait for it
    if (entrance?.frame(clamp(elapsed, 0, 0.25), W, H, renderer, colors.line, colors.accent)) return
    if (motion) T += dt
    const y = scrollY
    sv = lerp(sv, (y - lastY) / dt, 1 - Math.exp(-dt * 10))
    lastY = y
    const stretch = 1 + clamp(Math.abs(sv) / 26000, 0, 0.06)
    par.x = lerp(par.x, mouse.on ? (mouse.x / W) * 2 - 1 : 0, 1 - Math.exp(-dt * 3.5))
    par.y = lerp(par.y, mouse.on ? (mouse.y / H) * 2 - 1 : 0, 1 - Math.exp(-dt * 3.5))

    // where we are
    const u = motion ? clamp(y / (2 * H)) : 0
    const p = clamp((y - dTop) / dLen)
    remember(y, p)
    const flood = motion
      ? sm(seg(y, 0.9 * H, dTop + 0.35 * H)) * (1 - sm(seg(y, dTop + dLen - 0.35 * H, dTop + dLen + 0.95 * H)))
      : sm(seg(y, dTop - 0.7 * H, dTop - 0.1 * H)) * (1 - sm(seg(y, dBot - 0.8 * H, dBot - 0.1 * H)))
    const bg = mix(BLACK, colors.deep, Math.max(flood, stops.warm(y, H)))
    const barKey = y + 30 > kTop ? 'accent' : bg.join()
    if (barKey !== barColour) {
      barColour = barKey
      bar.style.setProperty('--barbg', barKey === 'accent' ? 'var(--accent)' : `rgb(${barKey})`)
    }
    const hubAlpha = motion
      ? lerp(1, 0.5, sm(seg(u, 0.75, 1))) * (1 - sm(seg(y, dTop + dLen - 0.3 * H, dTop + dLen + 0.5 * H)))
      : 1 - sm(seg(y, 0.15 * H, 0.9 * H))
    if (motion && settled) landing(y, stretch)
    const labelOpacity = hubAlpha > 0.01 ? (motion ? (1 - seg(y, 0.04 * H, 0.3 * H)) * clamp((T - 1.7) / 0.7) : 1 - seg(y, 0.1 * H, 0.6 * H)) : 0
    hubTagBox.style.opacity = labelOpacity.toFixed(2)
    hubTagBox.style.visibility = labelOpacity > 0.01 ? '' : 'hidden' // faded links must also leave the tab order
    if (cards) title(y, p, bg, stretch, cards.K)
    bar.classList.toggle('ink', y + 30 > kTop) // dark text over the contact block's accent

    // moving fast: the project headings stretch like the name does
    const stretched = motion && stretch > 1.002 ? `1 ${stretch.toFixed(3)}` : ''
    if (stretched !== headScale) { headScale = stretched; stopHeads.forEach(h => { h.style.scale = stretched }) }

    // draw
    follow(dt)
    renderer.background.setRGB(bg[0] / 255, bg[1] / 255, bg[2] / 255)
    renderer.begin(colors.line, colors.accent)
    if (hubAlpha > 0.01) drawHubLayer(u, p, hubAlpha, labelOpacity)
    else hub.dial(0)
    stops.draw(y, T, view, renderer)
    if (motion) {
      const first = stops.list[0]
      nextIn.a = first?.vis && first.in.ok ? first.a * (1 - seg(first.q, 0.45, 0.6)) : 0
      if (first) { nextIn.x = first.in.x; nextIn.y = first.in.y }
      drawDeckWires(y, p)
      joins(stops.list, T, H)
      flush(1, renderer)
    }
    renderer.end()
  }

  if (fine && motion) {
    window.addEventListener('pointermove', onMove, { passive: true })
    root.addEventListener('pointerleave', onLeave)
  }
  root.classList.add('drawn')
  // the CSS intro of the name plays first; after it, scrolling moves the name
  const settleTimer = motion ? window.setTimeout(() => { root.classList.add('settled'); settled = true }, Math.max(0, 1500 - performance.now())) : 0
  window.__sch = {
    ready: false,
    get stops() { return stops.list.map(s => (s.dead ? '!' : '') + s.def.id) },
    stopY: (id, q) => {
      const stop = stops.list.find(s => s.def.id === id)
      return stop ? stop.top + q * stop.len : -1
    },
    deckY: p => dTop + p * dLen,
    cards: () => (cards ? cards.positions().map((at, i) => ({ ...at, flipped: cards.flipped(i) })) : []),
    frameMs: [],
  }

  function firstMeasure() {
    measure()
    if (window.__sch) window.__sch.ready = true
    document.fonts?.ready.then(() => { if (alive) measure() })
  }

  return {
    frame,
    measure: firstMeasure,
    resize() {
      if (!measured) { firstMeasure(); return }
      if (settledLayout()) return
      const place = reading
      measure()
      if (place) restore(place)
      lastY = scrollY // a jump made by the new layout is not the reader scrolling fast
    },
    positionOf(id) {
      if (id === 'top') return 0
      const stop = stops.list.find(s => s.def.id === id)
      if (stop && motion) return stop.top + stop.len * 0.03
      const el = document.getElementById(id)
      return el ? docTop(el) : null
    },
    destroy() {
      alive = false
      entrance?.destroy()
      window.clearTimeout(settleTimer)
      window.removeEventListener('pointermove', onMove)
      root.removeEventListener('pointerleave', onLeave)
      root.classList.remove('drawn', 'settled')
      lines.forEach(el => { el.style.transform = '' })
      stopHeads.forEach(h => { h.style.scale = '' })
      heroFoot.style.opacity = ''
      hubTagBox.removeAttribute('style')
      cards?.destroy()
      stops.destroy()
      bar.classList.remove('ink')
      bar.style.removeProperty('--barbg')
      deckTitle.removeAttribute('style')
      delete window.__sch
    },
  }
}
