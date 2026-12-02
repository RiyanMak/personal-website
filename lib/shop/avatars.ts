// The avatars' drawings: original pets laid out on a 26 by 26 grid, each with its own effect.
// In a row, "." is empty, "e" is an eye that blinks, and every other letter looks its paint up in `pal`: a colour, or a
// function of x, y and time. The paint 'accent' takes the page's colour.
// dot(x, y, colour, alpha, z): without z the cell is part of the body. With z it is one loose ball floating at that
// depth, where positive is towards the viewer.
import { AVATARS, STARTER } from './catalog'

/** The grid is SIZE cells each way. A body stands on its second-last row. */
export const SIZE = 26
const INK = '#0c0c0a', ACCENT = 'accent', TURN = Math.PI * 2

export interface Block { x: number; y: number; z: number; eye: boolean; colour: string; alpha: number }
export interface Model {
  /** The body, one block per grid cell, keyed by cellKey. */
  cells: Map<string, Block>
  loose: Block[]
  /** The body's width in cells. */
  w: number
}
export const cellKey = (x: number, y: number) => `${x},${y}`

type Rows = readonly string[]
type Paint = string | ((x: number, y: number, t: number, on: boolean) => string)
type Dot = (x: number, y: number, colour: string, alpha?: number, z?: number, eye?: boolean) => void
interface Brush {
  t: number
  /** Where the body's top left cell sits on the grid. */
  ox: number
  oy: number
  w: number
  h: number
  rows: Rows
  /** The avatar's switch: see `on` in Art. */
  on: boolean
  dot: Dot
  body(each: (x: number, y: number, ch: string) => void): void
  shift(y: number): number
}
interface Art {
  rows: Rows | ((on: boolean) => Rows)
  /** Every set of rows `rows` can return, when it is a function. */
  frames?: readonly Rows[]
  /** For an avatar with a switch (Blindfold's band is up, Static is glitching): whether it is on at time t when nobody says. */
  on?(t: number): boolean
  pal: Record<string, Paint>
  /** The colour of a closed eye. Without it, the body's. */
  lid?: string
  blink?: boolean
  /** Rows the body is lifted by at time t. */
  bob?(t: number): number
  /** Cells row y slides sideways at time t. */
  shift?(y: number, t: number, on: boolean): number
  under?(brush: Brush): void
  over?(brush: Brush): void
}

const rnd = (a: number, b = 0, c = 0) => { const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return v - Math.floor(v) }
const glitching = (t: number) => t % 2.6 > 2.2
const unveiled = (t: number) => t % 5 > 2.8
const SHUT = ['..w.ww.w.w..', '.wwwwwwwwww.', '.wwwwwwwwww.', '.kkkkkkkkkk.', '.kkkkkkkkkk.', '.ssssssssss.', '..ssssssss..', '..dddddddd..', '.dddddddddd.', '..dd....dd..']
const OPEN = ['..w.ww.w.w..', '.wwwwwwwwww.', '.kkkkkkkkkk.', '.ssssssssss.', '.sbbssssbbs.', '.ssssssssss.', '..ssssssss..', '..dddddddd..', '.dddddddddd.', '..dd....dd..']

const ART: Record<string, Art> = {
  byte: {
    rows: ['......#.....', '......#.....', '..########..', '.##########.', '.##e####e##.', '.##e####e##.', '.##########.', '.##########.', '..########..', '..##....##..'],
    pal: { '#': ACCENT, e: INK },
    over: ({ dot, ox, oy, t }) => dot(ox + 6, oy - 1, '#ffffff', 0.5 + 0.5 * Math.sin(t * 5)),
  },
  matcha: {
    rows: ['..ffffffff....', '.cggggggggc...', '.cccccccccccc.', '.cceccccecc.c.', '.cceccccecc.c.', '.cccccccccccc.', '..cccccccc....', '...cccccc.....'],
    pal: { c: '#efe9d9', g: '#7fb53c', e: INK, f: (x, _y, t) => ((x + Math.floor(t * 3)) % 3 ? '#9ccc52' : '#c9e88f') },
    lid: '#efe9d9',
    over({ dot, ox, oy, t }) {
      for (let i = 0; i < 3; i++) {
        const rise = (t * 0.45 + i / 3) % 1, x = ox + 3 + i * 2.5 + Math.sin(t * 2 + i * 2 + rise * 5), y = oy - 1 - rise * 10, z = Math.sin(i * 2.1 + rise * 4) * 1.5
        dot(x, y, '#e9f5d0', (1 - rise) * 0.9, z)
        dot(x, y + 1, '#e9f5d0', (1 - rise) * 0.4, z)
      }
    },
  },
  onigiri: {
    rows: ['.....##.....', '....####....', '...######...', '..########..', '..#e####e#..', '.##e####e##.', '.##########.', '.###nnnn###.', '.###nnnn###.', '..##nnnn##..'],
    pal: { '#': '#f6f3ea', n: '#1d2b24', e: INK },
    bob: t => { const beat = t % 1.5; return beat < 0.5 ? -Math.round(Math.sin((beat / 0.5) * Math.PI) * 5) : 0 },
    over({ dot, ox, oy, t }) {
      const land = ((t % 1.5) - 0.5) / 0.35
      if (land < 0 || land > 1) return
      for (const side of [-1, 1]) for (let i = 0; i < 2; i++) dot(ox + 5.5 + side * (5 + land * (3 + i * 2)), oy + 9 - land * i * 3, '#f6f3ea', 1 - land, i ? 1.5 : -1.5)
    },
  },
  boombox: {
    blink: false,
    rows: ['##############', '#ooo######ooo#', '#oeo#mmmm#oeo#', '#ooo######ooo#', '##############', '.##........##.'],
    pal: { '#': '#ffb224', o: '#2a2233', e: (_x, _y, t) => ((t * 2) % 1 < 0.25 ? '#ffffff' : ACCENT), m: (x, _y, t) => ((x + Math.floor(t * 4)) % 2 ? '#2a2233' : '#5b4f72') },
    bob: t => ((t * 2) % 1 < 0.2 ? -1 : 0),
    over({ dot, ox, oy, t }) {
      for (let i = 0; i < 5; i++) {
        const tall = 1 + Math.floor((0.5 + 0.5 * Math.sin(t * 7 + i * 1.9)) * (0.55 + 0.45 * Math.sin(t * 2.3 + i * 0.8)) * 6)
        for (let k = 0; k < tall; k++) for (const dx of [0, 1]) dot(ox + i * 3 + dx, oy - 2 - k, k === tall - 1 ? '#ffffff' : ACCENT)
      }
      for (const side of [-1, 1]) {
        const rise = (t * 0.6 + (side + 1) / 4) % 1, x = ox + 6.5 + side * (9 + rise * 2), y = oy + 3 - rise * 12
        dot(x, y, '#ffffff', 1 - rise, 0)
        dot(x + 1, y - 1, '#ffffff', 1 - rise, 0)
        dot(x + 1, y - 2, '#ffffff', 1 - rise, 0)
      }
    },
  },
  ember: {
    lid: '#ffc233',
    rows: ['.....#.....', '....##.....', '....###....', '...#####...', '..#######..', '.#########.', '.##e###e##.', '.##e###e##.', '.#########.', '..#######..'],
    pal: {
      e: INK,
      '#': (x, y, t) => {
        const heat = y / 9 - (Math.abs(x - 5) / 5) * 0.45 + (rnd(x, y, Math.floor(t * 9)) - 0.5) * 0.35
        return heat > 0.75 ? '#fff3b0' : heat > 0.5 ? '#ffc233' : heat > 0.22 ? '#ff7a1a' : '#ff3b1f'
      },
    },
    shift: (y, t) => (y < 4 ? Math.round(Math.sin(t * 6 + y * 0.9) * (4 - y) * 0.3) : 0),
    over({ dot, ox, oy, t }) {
      for (let i = 0; i < 5; i++) {
        const rise = (t * 0.7 + i * 0.2) % 1
        dot(ox + 5 + Math.sin(i * 9.1 + rise * 6) * (2 + rise * 3), oy - rise * 12, rise < 0.5 ? '#ffc233' : '#ff3b1f', 1 - rise, Math.cos(i * 4.7) * 2)
      }
    },
  },
  static: {
    lid: '#15131f',
    on: glitching,
    rows: ['..#......#..', '...#....#...', '############', '#ssssssssss#', '#ssessssess#', '#ssessssess#', '#ssssssssss#', '#sssmmmmsss#', '############', '.##......##.'],
    pal: {
      '#': '#e9e7f2', e: '#3df2ff', m: '#3df2ff',
      s: (x, y, t, on) => (on ? (rnd(x, y, Math.floor(t * 24)) > 0.6 ? '#8d8aa0' : '#15131f') : y === 3 + (Math.floor(t * 5) % 5) ? '#2a2740' : '#15131f'),
    },
    shift: (y, t, on) => (on ? Math.round((rnd(y, Math.floor(t * 14)) - 0.5) * 4) : 0),
    under({ dot, body, shift, ox, oy, on }) {
      if (!on) return
      body((x, y) => {
        dot(ox + x + shift(y) - 2, oy + y, '#ff2bd6', 0.75, -4)
        dot(ox + x + shift(y) + 2, oy + y, '#3df2ff', 0.75, -6)
      })
    },
  },
  blindfold: {
    blink: false,
    frames: [SHUT, OPEN],
    on: unveiled,
    rows: on => (on ? OPEN : SHUT),
    pal: { w: '#f3f3f8', k: '#0d0d14', s: '#f0d6c2', d: '#191b3d', b: (x, _y, t) => (rnd(x, Math.floor(t * 10)) > 0.5 ? '#edfeff' : '#7ff3f8') },
    over({ dot, ox, oy, t, on }) {
      if (on) {
        const spread = (t * 1.2) % 1
        // the ring comes forward off the face as it spreads
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * TURN + t * 0.5
          dot(ox + 5.5 + Math.cos(a) * (3 + spread * 8), oy + 4 + Math.sin(a) * (3 + spread * 8) * 0.8, '#42a6e5', 1 - spread, 3 + spread * 3)
        }
        return
      }
      const a = t * 4, x = ox + 14, y = oy + 1
      dot(x, y, '#a24dff', 0.4 + 0.4 * Math.abs(Math.sin(t * 2)), 0)
      dot(x + Math.cos(a) * 2, y, '#ff2440', 1, Math.sin(a) * 2)
      dot(x - Math.cos(a) * 2, y, '#2e9bff', 1, -Math.sin(a) * 2)
    },
  },
  cosmo: {
    lid: '#07061a',
    rows: ['...######...', '..########..', '.##########.', '.##########.', '.##e####e##.', '.##e####e##.', '.##########.', '.##########.', '..########..', '..#..##..#..'],
    pal: {
      e: '#ffffff',
      '#': (x, y, t) => {
        const sky = x + Math.floor(t * 3), star = rnd(sky, y)
        return star > 0.9 ? (rnd(sky, y, Math.floor(t * 2)) > 0.4 ? '#ffffff' : '#9a8cff') : star > 0.8 ? '#3b2f7a' : '#07061a'
      },
    },
    // an outline in the page's colour, one cell out from the body all the way round
    under({ dot, rows, ox, oy, w, h }) {
      const full = (x: number, y: number) => (rows[y]?.[x] ?? '.') !== '.'
      for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) if (!full(x, y) && (full(x - 1, y) || full(x + 1, y) || full(x, y - 1) || full(x, y + 1))) dot(ox + x, oy + y, ACCENT)
    },
    // the moon really circles: z takes it behind the body and round to the front, with a fading tail
    over({ dot, ox, oy, t }) {
      for (const [lag, alpha] of [[0.5, 0.15], [0.25, 0.4], [0, 1]]) {
        const a = t * 1.3 - lag
        dot(ox + 5.5 + Math.cos(a) * 10, oy + 4.5 + Math.sin(a) * 2, '#ffe9a8', alpha, Math.sin(a) * 8)
      }
    },
  },
  prism: {
    lid: '#ffffff',
    rows: ['....####....', '...######...', '..########..', '.##########.', '###e####e###', '###e####e###', '.##########.', '..########..', '...######...', '....####....', '.....##.....'],
    pal: { e: INK, '#': (x, y, t) => (Math.abs(x + y + 10 - ((t * 16) % 44)) < 1 ? '#ffffff' : `hsl(${(x * 16 + y * 12 + t * 90) % 360}, 95%, 68%)`) },
    bob: t => Math.round(Math.sin(t * 1.8) * 1.2),
    over({ dot, ox, oy, t }) {
      [[-3, 1, 2], [14, 3, -2], [0, -3, 3], [13, -2, -3]].forEach(([x, y, z], i) => {
        const twinkle = (t * 0.8 + i * 0.27) % 1
        if (twinkle > 0.4) return
        dot(ox + x, oy + y, '#ffffff', 1, z)
        if (twinkle > 0.12 && twinkle < 0.28) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) dot(ox + x + dx, oy + y + dy, '#ffffff', 0.7, z)
      })
    },
  },
}

const artOf = (id: string) => ART[id] ?? ART[STARTER]

/** Every drawing an avatar can show, with the letters each uses, for checking them. */
export const framesOf = (id: string) => {
  const art = artOf(id)
  return { frames: art.frames ?? (typeof art.rows === 'function' ? [] : [art.rows]), paints: Object.keys(art.pal) }
}

/** Each avatar runs a little out of step with the next, so a row of them does not move as one. */
export const lagOf = (id: string) => Math.max(0, AVATARS.findIndex(avatar => avatar.id === id)) * 0.7

/**
 * One frame of an avatar at `time` seconds: its body cells, and the loose balls its effect floats around it.
 * `lit` sets the switch of an avatar that has one (see `on` in Art). Left out, its own clock decides.
 */
export function build(id: string, time: number, accent: string, lit?: boolean): Model {
  const art = artOf(id), t = time + lagOf(id), on = lit ?? art.on?.(t) ?? false
  const rows = typeof art.rows === 'function' ? art.rows(on) : art.rows, w = rows[0].length, h = rows.length
  const ox = (SIZE - w) >> 1, oy = SIZE - 2 - h + (art.bob ? art.bob(t) : Math.round(Math.sin(t * 2.2) * 0.6))
  const shift = (y: number) => (art.shift ? art.shift(y, t, on) : 0)
  const cells = new Map<string, Block>(), loose: Block[] = []
  const dot: Dot = (x, y, colour, alpha = 1, z, eye = false) => {
    const paint = colour === ACCENT ? accent : colour
    if (z !== undefined) { loose.push({ x, y, z, eye, colour: paint, alpha }); return }
    const cell = { x: Math.round(x), y: Math.round(y), z: 0, eye, colour: paint, alpha }, key = cellKey(cell.x, cell.y)
    // a see-through dot never replaces a cell that is already there
    if (alpha === 1 || !cells.has(key)) cells.set(key, cell)
  }
  const body: Brush['body'] = each => rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') each(x, y, ch) }))
  const brush: Brush = { t, ox, oy, w, h, rows, on, dot, body, shift }
  const blink = art.blink !== false && t % 3.4 > 3.25
  art.under?.(brush)
  body((x, y, ch) => {
    const paint = ch === 'e' && blink ? (art.lid ?? art.pal['#']) : art.pal[ch]
    dot(ox + x + shift(y), oy + y, typeof paint === 'function' ? paint(x, y, t, on) : paint, 1, undefined, ch === 'e')
  })
  art.over?.(brush)
  return { cells, loose, w }
}
