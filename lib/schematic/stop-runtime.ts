// Plays the stops: each is a pinned block of server-rendered text with one scene drawn behind it. The scroll position
// inside a stop drives the scene, its captions, legend and labels. Ported from design/prototypes/schematic.html.

import { $, $$, docTop, place } from './dom'
import { RAD, clamp, discard, dot, far, flush, light, project, seg, setCam, setLight, setTorch, sm } from './kit'
import type { Sink } from './kit'
import type { SceneDef } from './stops/types'

export interface StopState {
  def: SceneDef
  sec: HTMLElement
  pin: HTMLElement
  tagBox: HTMLElement
  tags: { li: HTMLElement; tag: SceneDef['tags'][number] }[]
  stepEls: HTMLElement[]
  legendEls: HTMLElement[]
  dots: number[]
  /** Text boxes in the pinned block's coordinates; labels that would land on them are hidden. */
  avoid: [number, number, number, number][]
  top: number
  len: number
  bot: number
  step: number
  done: Record<string, number>
  a: number
  q: number
  off: number
  vis: boolean
  shown: boolean
  dead: boolean
  in: { x: number; y: number; ok: boolean }
  out: { x: number; y: number; ok: boolean }
}

export interface View {
  W: number
  H: number
  phone: boolean
  motion: boolean
  par: { x: number; y: number }
  mouse: { x: number; y: number; on: boolean }
}

function mount(def: SceneDef): StopState | null {
  const sec = document.getElementById(def.id)
  if (!sec) return null
  const tagBox = $('.tags', sec)
  $$('.sys-text > *', sec).forEach((el, i) => { el.classList.add('rv'); el.style.setProperty('--i', String(i)) })
  const tags = def.tags.map(tag => {
    const li = document.createElement('li')
    li.textContent = tag.t
    if (tag.wire) li.className = 'wire'
    if (tag.note) {
      const note = document.createElement('span')
      note.className = 'mine'
      note.textContent = ` · ${tag.note}`
      li.append(note)
    }
    tagBox.append(li)
    return { li, tag }
  })
  return {
    def, sec, pin: $('.sys-pin', sec), tagBox, tags, stepEls: $$('.steps li', sec), legendEls: $$('.agents li', sec),
    dots: [], avoid: [], top: 0, len: 1, bot: 0, step: -1, done: {}, a: 0, q: 0, off: 0, vis: false, shown: false, dead: false,
    in: { x: 0, y: 0, ok: false }, out: { x: 0, y: 0, ok: false },
  }
}

// Captions, legend chips and labels follow the stop's scroll position.
function updateText(s: StopState, view: View, q: number, opacity: number) {
  const { def } = s, step = def.stepAt.filter(v => q >= v).length
  if (step !== s.step) {
    s.step = step
    s.stepEls.forEach((li, i) => li.classList.toggle('on', i === step))
  }
  def.legendAt.forEach((at, i) => s.legendEls[i]?.classList.toggle('done', q >= at))
  s.tagBox.style.opacity = opacity.toFixed(2)
  if (opacity <= 0.01) return
  for (const { li, tag } of s.tags) {
    const at = tag.hidden || (tag.from ?? 0) > q ? null : project(...tag.at) // not drawn yet, or out of sight
    if (!at) { li.style.opacity = '0'; continue }
    // the room a label takes beside its point: to the right when anchored by its left edge, to the left by its right
    const x = at.x, y = at.y, depth = at.z, ly = y - s.off, x0 = tag.ax === '0%' ? x : tag.ax ? x - 170 : x - 70, x1 = tag.ax === '0%' ? x + 170 : tag.ax ? x : x + 70
    const clear = x > 30 && x < view.W - 30 && y > 70 && y < view.H - 20 && !s.avoid.some(r => x1 > r[0] && x0 < r[2] && ly + 4 > r[1] && ly - 20 < r[3])
    li.style.opacity = (clear ? clamp(0.35 + clamp(1.4 - (depth / far()) * 1.6) * light(tag.at[0], tag.at[2])) : 0).toFixed(2)
    place(li, x, ly, tag.ax ?? '-50%', tag.ay ?? '-100%')
    if (tag.id) li.classList.toggle('lit', (s.done[tag.id] ?? 0) > 0)
  }
}

/** Points the camera at a stop's scene for scroll position q at t seconds; `shift` rides it up or down the screen. */
export function poseCamera(def: SceneDef, q: number, view: View, t: number, shift: number) {
  const { W, H, phone, motion, par } = view
  const c = def.camera(motion ? q : 0.5, phone)
  setCam(
    c.x, c.y ?? 0.45, c.z,
    c.az * RAD + (motion ? Math.sin(t * 0.3) * 1.4 * RAD : 0) + par.x * 0.05,
    c.el * RAD - par.y * 0.03,
    c.dist * (motion ? 1 : 1.45),
    W * (c.cx ?? (phone ? 0.5 : 0.53)),
    H * (c.cy ?? (phone ? 0.6 : 0.58)) + shift,
    true, // upright: a node's stem and the wire that leaves it make one straight line
  )
  setLight(c.lx ?? c.x + 0.4, c.lz ?? c.z, motion ? c.lr2 ?? 40 : 400, 0.2)
}

export function createStops(scenes: SceneDef[]) {
  const stops = scenes.map(mount).filter((s): s is StopState => s !== null)

  function drawOne(s: StopState, i: number, y: number, t: number, view: View, sink: Sink) {
    const { H, motion, mouse } = view
    const def = s.def, off = y < s.top ? s.top - y : y > s.top + s.len ? s.top + s.len - y : 0
    s.vis = false
    s.q = clamp((y - s.top) / s.len)
    s.off = off
    if (motion && !s.shown && y > s.top - 0.45 * H) { s.shown = true; s.pin.classList.add('in') }
    // The first stop fades in where it stands while the cards leave. Every other stop rides in and out with its own text.
    const fadeIn = i === 0 && off > 0
    const alpha = s.dead || (motion && Math.abs(off) > H * 1.25) ? 0
      : motion ? (fadeIn ? sm(seg(y, s.top - 0.9 * H, s.top - 0.12 * H)) : 1)
      : 0.4 * sm(seg(y, s.top - 0.8 * H, s.top - 0.2 * H)) * (1 - sm(seg(y, s.bot - 0.9 * H, s.bot - 0.2 * H)))
    if (alpha <= 0.01) {
      if (s.a) { s.a = 0; updateText(s, view, s.q, 0) }
      return
    }
    try {
      poseCamera(def, s.q, view, t, motion && !fadeIn ? off : 0)
      if (mouse.on) setTorch(mouse.x, mouse.y)
      for (let k = 0; k < s.dots.length; k += 2) dot(s.dots[k], 0, s.dots[k + 1], 0.5)
      s.done = def.draw(motion ? s.q : 1, t)
    } catch (error) { // one broken stop must not freeze the page: it is dropped and the rest keeps drawing
      console.error(`stop "${def.id}" failed and was switched off:`, error)
      s.dead = true
      discard()
      return
    }
    const entry = project(...def.entry)
    s.in.ok = entry !== null
    if (entry) { s.in.x = entry.x; s.in.y = entry.y }
    const exit = project(...def.exit)
    s.out.ok = exit !== null
    if (exit) { s.out.x = exit.x; s.out.y = exit.y }
    flush(alpha, sink)
    s.vis = true
    s.a = alpha
    updateText(s, view, s.q, motion ? alpha : 0)
    setTorch(null)
  }

  return {
    list: stops,

    measure(H: number, phone: boolean) {
      const spacing = phone ? 1.6 : 0.8
      for (const s of stops) {
        s.top = docTop(s.sec)
        s.len = Math.max(1, s.sec.offsetHeight - H)
        s.bot = s.top + s.sec.offsetHeight
        const [x0, x1, z0, z1] = s.def.floor
        s.dots = []
        for (let x = x0; x <= x1; x += spacing) for (let z = z0; z <= z1; z += spacing) s.dots.push(x, z)
        const pin = s.pin.getBoundingClientRect()
        s.avoid = $$('.sys-text > *, .steps, .agents', s.sec).map(el => {
          const r = el.getBoundingClientRect()
          // the reveal animation shifts the text: measure where it settles, not where it is right now
          const shift = new DOMMatrix(getComputedStyle(el).transform).m42
          return [r.left - pin.left - 12, r.top - pin.top - shift - 10, r.right - pin.left + 12, r.bottom - pin.top - shift + 10]
        })
      }
    },

    /** How much of the deep colour the stops ask for behind them at scroll y. */
    warm(y: number, H: number) {
      let warm = 0
      for (const s of stops)
        if (s.def.warm) warm = Math.max(warm, s.def.warm * sm(seg(y, s.top - 0.9 * H, s.top - 0.1 * H)) * (1 - sm(seg(y, s.bot - 0.9 * H, s.bot - 0.1 * H))))
      return warm
    },

    draw(y: number, t: number, view: View, sink: Sink) {
      stops.forEach((s, i) => drawOne(s, i, y, t, view, sink))
    },

    destroy() {
      for (const s of stops) {
        s.tagBox.replaceChildren()
        s.pin.classList.remove('in')
        $$('.rv', s.sec).forEach(el => el.classList.remove('rv'))
        s.stepEls.forEach(el => el.classList.remove('on'))
        s.legendEls.forEach(el => el.classList.remove('done'))
      }
    },
  }
}
