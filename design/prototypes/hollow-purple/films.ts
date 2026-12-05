// Preview only. Three ways the page could make Hollow Purple as it scrolls. Each frame is a function of the scroll
// position alone, so scrolling back plays it backwards; only Carve also follows the pointer.
import { clamp, eInOut, eOut, keyed, lerp, project, seg, sm } from '../../../lib/schematic/kit'
import { poseCamera, type View } from '../../../lib/schematic/stop-runtime'
import { SCENES } from '../../../lib/schematic/stops'
import globe from '../../../lib/schematic/stops/offduty'
import type { Layer, Mark, Orb, Shot } from './stage'
import { drawStop, sheet, title, wall } from './worlds'

export interface Studio {
  view: View
  dpr: number
  a: Layer
  b: Layer
  /** Where the pointer is, eased. Carve reads it every frame. */
  pointer: { x: number; y: number }
  carve(marks: Mark[], width: number): void
}

export interface Film {
  id: string
  /** Screens of scrolling from its start to its end. */
  screens: number
  /** What the caption says from each scroll position on, and what it says instead where reduced motion has switched the bending off. */
  beats: [from: number, text: string, calm?: string][]
  /**
   * Sets the layers' type for this size of screen. Returns the frame for scroll position p (0 to 1) at t seconds;
   * `now` is the clock that keeps running under reduced motion, where t stands still.
   */
  build(studio: Studio): (p: number, t: number, now: number) => Shot
}

const GONE: Orb = { x: 0, y: 0, r: 0 }
const REST: Shot = {
  blue: GONE, red: GONE, hole: GONE, core: 0, twist: 0, flash: 0, ring: [0, 0], zoom: 1, sheet: false, cut: false, gap: null,
  say: { blue: false, red: false, purple: false },
}
const scene = (id: string) => SCENES.find(def => def.id === id)!
/** How big a technique is on this screen. */
const radius = ({ W, H }: View) => clamp(Math.min(W, H) * 0.105, 52, 108)
/** Grows from `from` to `to` at a rate that looks even: each step multiplies the size. */
const swell = (from: number, to: number, k: number) => from * (to / from) ** k
/** 1 at `at`, falling to 0 `width` either side. */
const burst = (p: number, at: number, width: number) => clamp(1 - Math.abs(p - at) / width) ** 2

// ---------- 1. Through: the hole is the door to the next section ----------
const MEET = 0.52

const through: Film = {
  id: 'through',
  screens: 6,
  beats: [
    [0, 'Scroll down. Two techniques are on their way in.'],
    [0.07, 'Blue pulls. Every line near it is dragged towards one point.', 'Blue comes in from the left. With reduced motion on, it leaves the lines where they are.'],
    [0.24, 'Red pushes. Nothing gets inside its ring.', 'Red comes in from the right.'],
    [0.38, 'Bring them together and the two bends cancel out.', 'Bring them together.'],
    [MEET, 'What is left is a hole. That is Hollow Purple.'],
    [0.6, 'The hole opens onto the next section. For a moment the sphere is its globe.'],
    [0.76, 'Keep scrolling and it takes the whole screen.'],
    [0.88, 'You are through. Scroll back up and it closes behind you.'],
  ],
  build({ view, dpr, a, b }) {
    const { W, H } = view, R = radius(view)
    // where the next section's globe will stand: the two meet at its middle, so the hole opens exactly onto it
    poseCamera(globe, 0, view, 0, 0)
    const [gx, gy, gz] = globe.centre, reach = globe.entry[1] - gy
    const top = { ...project(gx, gy + reach, gz)! }, foot = { ...project(gx, gy - reach, gz)! }
    const cx = top.x, cy = (top.y + foot.y) / 2, limb = ((foot.y - top.y) / 2) * 1.03
    const far = W * 0.5 + R * 6.2 // out of sight, and out of reach of anything on screen
    const park = Math.max(W * 0.25, R * 1.6)
    const cover = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + 50
    title(a, 'leading', view, dpr)(0)
    title(b, 'offduty', view, dpr)(0)
    return (p, t) => {
      a.begin()
      drawStop(a, scene('leading'), lerp(0.5, 1, seg(p, 0, MEET)), t, view)
      a.end()
      const met = p >= MEET
      if (met) {
        b.begin()
        drawStop(b, globe, lerp(0, 0.3, seg(p, MEET, 1)), t, view)
        b.end()
      }
      // each comes in alone and waits; then they wind in round the middle, faster as they close
      const close = seg(p, 0.38, MEET), spin = 1.7 * Math.PI * close * close
      const at = (reach: number, angle: number): Orb => ({ x: cx + Math.cos(angle) * reach, y: cy + Math.sin(angle) * reach * 0.7, r: met ? 0 : R })
      // the hole: a charged sphere, then it grows until its edge is the globe's, waits there, and takes the screen
      const size = !met ? 0
        : p < MEET + 0.05 ? lerp(R, R * 0.84, sm(seg(p, MEET, MEET + 0.05)))
        : p < 0.74 ? swell(R * 0.84, limb, eInOut(seg(p, MEET + 0.05, 0.68)))
        : swell(limb, Math.max(limb, cover), eInOut(seg(p, 0.74, 0.88)))
      return {
        ...REST,
        blue: at(close > 0 ? park * (1 - close) : keyed(p, [[0.03, far], [0.2, park]]), Math.PI + spin),
        red: at(close > 0 ? park * (1 - close) : keyed(p, [[0.2, far], [0.36, park]]), spin),
        hole: { x: cx, y: cy, r: size },
        core: met ? 1 - sm(seg(p, MEET + 0.03, MEET + 0.16)) : 0,
        twist: 1.5 * sm(seg(p, 0.06, 0.2)) * (1 - sm(close)),
        flash: burst(p, MEET, 0.04),
        ring: met ? [lerp(R, cover, eOut(seg(p, MEET, MEET + 0.16))), 1 - seg(p, MEET, MEET + 0.16)] : [0, 0],
        zoom: lerp(0.84, 1, eOut(seg(p, MEET, 0.68))),
        say: { blue: p > 0.09 && p < MEET - 0.05, red: p > 0.27 && p < MEET - 0.05, purple: p > MEET + 0.035 && p < MEET + 0.14 }, // named once the flash has died down
      }
    }
  },
}

// ---------- 2. Carve: the cursor is Purple, and it cuts through to the block underneath ----------
const HOLD = 3.2, LIFE = 5.4 // seconds a cut stays open, and until its glow has died away too

const carve: Film = {
  id: 'carve',
  screens: 4.5,
  beats: [
    [0, 'Scroll, and move the mouse. Blue and Red circle the cursor, or the middle of a touch screen.'],
    [0.1, 'Now it is Hollow Purple. Move it across the words, or just keep scrolling.'],
    [0.3, 'The cut shows the Contact block underneath, then closes up.'],
    [0.86, 'At the end it takes the whole screen, and you are in Contact.'],
  ],
  build({ view, dpr, a, b, pointer, carve: paint }) {
    const { W, H } = view, R = radius(view) * 0.62, MAKE = 0.1, END = 0.86, travel = 4.5 * H
    const rows = wall(a, view, dpr, travel)
    sheet(b, view, dpr)
    // In page pixels, so a cut scrolls with the words it was made in. Kept between frames on purpose: it is the one
    // thing here that the scroll position does not decide.
    const trail: { x: number; y: number; born: number }[] = []
    return (p, t, now) => {
      const y = p * travel, { x, y: py } = pointer
      a.begin()
      rows(y)
      a.end()
      const made = p >= MAKE, k = seg(p, 0, MAKE), turn = t * 1.3 + k * 5, apart = R * 2.4 * (1 - sm(k))
      const beside = (way: number): Orb => (made ? GONE : { x: x + Math.cos(turn) * apart * way, y: py + Math.sin(turn) * apart * way, r: R * 0.72 })
      const tip = trail.at(-1)
      if (made && p < END && (!tip || Math.hypot(tip.x - x, tip.y - py - y) > 9)) trail.push({ x, y: py + y, born: now })
      while (trail.length && (now - trail[0].born > LIFE || trail.length > 600)) trail.shift()
      if (trail.length) paint(trail.map(mark => ({ x: mark.x, y: mark.y - y, a: 1 - seg(now - mark.born, HOLD, LIFE) ** 2 })), R)
      const end = seg(p, END, 1), cover = Math.hypot(Math.max(x, W - x), Math.max(py, H - py)) + 50
      return {
        ...REST,
        blue: beside(-1),
        red: beside(1),
        hole: { x, y: py, r: made ? swell(R, cover, eInOut(end)) : 0 },
        core: made ? 0.5 * (1 - end) : 0,
        flash: 0.6 * burst(p, MAKE, 0.03),
        sheet: true,
        cut: trail.length > 0,
        say: { blue: false, red: false, purple: p > MAKE + 0.025 && p < MAKE + 0.1 },
      }
    }
  },
}

// ---------- 3. Charge: the whole page winds it up, and the last screen fires it ----------
const END = 0.86

const charge: Film = {
  id: 'charge',
  screens: 5.6,
  beats: [
    [0, 'Scroll down. Blue and Red wait at the bottom corners.'],
    [0.08, 'They close in as you read, so the gap shows how far down the page you are.'],
    [0.6, 'Near the end they are big enough to bend the drawing.', 'Near the end they grow.'],
    [END, 'They meet where the page ends.'],
    [0.9, 'Hollow Purple burns through the bottom, and Contact rises.'],
  ],
  build({ view, dpr, a, b }) {
    const { W, H, phone } = view, travel = 5.6 * H, pitch = 1.7 * H, hold = 0.7 * H
    const stops = (['carerelay', 'ares', 'bsg'] as const).map(id => ({ def: scene(id), ride: title(a, id, view, dpr) }))
    sheet(b, view, dpr)
    const y0 = H - (phone ? 92 : 66), inset = clamp(W * 0.034, 18, 48) + 40, grown = radius(view) * 0.5
    return (p, t) => {
      const y = p * travel
      a.begin()
      stops.forEach(({ def, ride }, i) => {
        // pinned for a while, then it rides away as the next rides in: how the site's own stops behave
        const top = i * pitch, len = i === stops.length - 1 ? travel - top : hold
        const off = y < top ? top - y : y > top + len ? top + len - y : 0
        ride(off)
        if (Math.abs(off) < H * 1.2) drawStop(a, def, clamp((y - top) / len), t, view, off)
      })
      a.end()
      const met = p >= END, k = seg(p, 0, END), r = lerp(phone ? 13 : 16, grown, sm(seg(p, 0.5, END)))
      const apart = (W - inset * 2) * (1 - k)
      // fired: it swells and sinks below the screen, so its edge comes up the page as one wide arc
      const fire = seg(p, END + 0.03, 1), sink = 1.15 * W * fire ** 1.5, rise = (H + 0.14 * W + 60) * eInOut(fire)
      return {
        ...REST,
        blue: met ? GONE : { x: lerp(inset, W / 2, k), y: y0, r },
        red: met ? GONE : { x: lerp(W - inset, W / 2, k), y: y0, r },
        hole: { x: W / 2, y: y0 + sink, r: met ? grown * 1.2 + sink + rise : 0 },
        core: met ? 1 - sm(seg(fire, 0, 0.3)) : 0,
        flash: burst(p, END, 0.025),
        ring: met ? [lerp(grown, W * 0.6, eOut(seg(p, END, END + 0.08))), 1 - seg(p, END, END + 0.08)] : [0, 0],
        sheet: true,
        gap: met ? null : apart,
        say: { blue: !met && p > 0.02 && apart > 300, red: !met && p > 0.02 && apart > 300, purple: p > END + 0.02 && fire < 0.25 },
      }
    }
  },
}

export const FILMS: Film[] = [through, carve, charge]
