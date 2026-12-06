// What the page tells the avatar in the corner, and what each avatar does about it. Nothing here touches the browser,
// so the unit tests can run it. The traits are Claude's picks, shown to Riyan in the avatar-reactions preview (in git history).

export interface Mood {
  /** The stop or section the reader has settled on, by its id on the page, or '' for none. */
  stop: string
  /** Both Awards eyes have opened, and the reader is still on Awards. */
  eyes: boolean
  /** Whether a song is on now. Null when the page has no music to go by. */
  playing: boolean | null
  /** How fast the page is scrolling, from 0 to 1. */
  speed: number
  /** 1 while it scrolls down, -1 up. */
  dir: number
  /** The stop on screen has not paid its coins today. */
  unpaid: boolean
  /** Coins were paid a moment ago. */
  paid: boolean
}

export const CALM: Mood = { stop: '', eyes: false, playing: null, speed: 0, dir: 1, unpaid: false, paid: false }

export interface Act {
  /** How fast the avatar's own animation runs: 1 is its usual pace, and below 0 it runs backwards. */
  rate: number
  /** Sets the switch in its drawing (Blindfold's band, Static's glitch). Left out, the drawing decides for itself. */
  lit?: boolean
}

/** The scroll speed at which Static starts to glitch. */
export const GLITCH_AT = 0.4

const ACTS: Record<string, (mood: Mood) => Act> = {
  byte: mood => ({ rate: mood.unpaid ? 3 : 1 }),
  matcha: mood => ({ rate: mood.stop === 'offduty' ? 2.4 : 1 }),
  onigiri: mood => ({ rate: 1 + mood.speed * 2.5 }),
  // with no music on the page there is nothing to stop for
  boombox: mood => ({ rate: mood.playing === false ? 0 : 1 }),
  ember: mood => ({ rate: mood.stop === 'ares' ? 2.6 : 1 }),
  static: mood => ({ rate: 1, lit: mood.speed > GLITCH_AT ? true : undefined }),
  blindfold: mood => ({ rate: 1, lit: mood.eyes }),
  cosmo: mood => ({ rate: 0.4 + mood.dir * mood.speed * 5 }),
  prism: mood => ({ rate: mood.paid ? 4 : 1 }),
}

/** What the avatar `id` does in this mood. One with no trait keeps its usual pace. */
export const act = (id: string, mood: Mood): Act => ACTS[id]?.(mood) ?? { rate: 1 }

/** Scrolling this many px a second counts as full speed. */
export const FAST = 3500
const SHORTEST = 8 // ms: two scroll events closer than this are measured as this far apart
const FADE = 300 // ms the speed takes to die away once the page stops

/** How fast the page moved, from 0 to 1, having gone `px` in `ms`. */
export const pace = (px: number, ms: number) => Math.min(1, (Math.abs(px) / Math.max(ms, SHORTEST)) * 1000 / FAST)

/** The scroll speed `ms` after the page last moved, so an avatar calms down once the reader stops. */
export const fading = (speed: number, ms: number) => speed * Math.max(0, 1 - ms / FADE)

/** Seconds on one place before the reader counts as settled there. A link that glides past does not get that long. */
export const SETTLE = 0.5

export interface Seen { id: string; secs: number }

/** The place whose box holds the middle of a screen `height` px tall, or '' when none does. */
export const placeAt = (boxes: readonly { id: string; top: number; bottom: number }[], height: number) =>
  boxes.find(box => box.top < height / 2 && box.bottom > height / 2)?.id ?? ''

export interface Box { left: number; top: number; right: number; bottom: number }

const BUBBLE_W = 232 // px: the widest the speech bubble gets (.sh-say in schematic.css)
const BUBBLE_H = 80 // px: taller than it gets, with its gap
const CORNER = 0.35 // a caption is a box no taller than this share of the screen; the text version's long lists are not

/**
 * How far to raise the speech bubble, in px, so it sits above `caption` and not on it. A stop keeps its step caption
 * right where the bubble would go, above the avatar (`pal`). 0 when the caption is absent or out of the bubble's way.
 */
export function liftOver(pal: Box, caption: Box | null, height: number) {
  if (!caption || caption.top < 0 || caption.bottom - caption.top > height * CORNER) return 0
  const beside = caption.right > pal.right - BUBBLE_W && caption.left < pal.right
  const under = caption.top < pal.top && caption.bottom > pal.top - BUBBLE_H
  return beside && under ? pal.top - caption.top : 0
}

/** How long the reader has now stayed on `here`, `dt` seconds after the last look. A new place starts from nothing. */
export const settle = (seen: Seen, here: string, dt: number): Seen => (here === seen.id ? { id: here, secs: seen.secs + dt } : { id: here, secs: 0 })
