'use client'

// The worn avatar in the corner. It trots while the page scrolls, bounces when pressed and hops when coins are paid.
// On the home page it also notices things: it turns to what the reader has settled on and says a line about it, it
// reacts to the Awards eyes and the music badge, and it shows its own trait (lib/shop/mood.ts).
// Loaded only for a visitor who has a companion (see Companion.tsx).
import { useCallback, useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import type { Listening } from '@/lib/music/lastfm'
import { polled } from '@/lib/music/live'
import { STOPS } from '@/lib/schematic/content'
import { DID } from '@/lib/schematic/dom'
import { AVATARS } from '@/lib/shop/catalog'
import { PLACES, TOO_FAST, eyesLine, lineFor, songLine } from '@/lib/shop/lines'
import { GLITCH_AT, SETTLE, fading, liftOver, pace, placeAt, settle, type Mood, type Seen } from '@/lib/shop/mood'
import { lookAt, repaintPets } from '@/lib/shop/pets'
import { getShop, today, useShop } from '@/lib/shop/store'
import Pet from './Pet'

const KICK_MAX = 14 // px the trot can lift it
const KICK_PER_PX = 0.08
const REST_BELOW = 0.2
const LOOK_EVERY = 0.25 // seconds between looks at where the reader is
const SAY_FOR = 4200 // ms a line stays up
const PAID_FOR = 3000 // ms after coins are paid that still count as "a moment ago"
const STUTTER_EVERY = 8000 // ms: Static complains about the speed no more often than this
const STILL = '(prefers-reduced-motion: reduce)'
const STOP_IDS: string[] = STOPS.map(stop => stop.id)

const HOP_MS = 550, FLINCH_MS = 750, RISE_MS = 1100
const HOP: Keyframe[] = [{ translate: '0 0' }, { translate: '0 -22px', offset: 0.35 }, { translate: '0 0', offset: 0.7 }, { translate: '0 -6px', offset: 0.85 }, { translate: '0 0' }]
const FLINCH: Keyframe[] = [
  { transform: 'none' },
  { transform: 'translate(12px, -16px) rotate(9deg)', offset: 0.12 },
  { transform: 'translate(8px, 0) rotate(-5deg)', offset: 0.26 },
  { transform: 'translate(11px, 0) rotate(5deg)', offset: 0.4 },
  { transform: 'translate(8px, 0) rotate(-3deg)', offset: 0.54 },
  { transform: 'none' },
]
const RISE: Keyframe[] = [{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 -24px' }]
// what stands in for a move when motion is reduced: nothing travels, it only dims or shows for a moment
const BLINK: Keyframe[] = [{ opacity: 0.4 }, { opacity: 1 }]
const SHOW: Keyframe[] = [{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }]
const FADE_MS = 250 // a little longer than the bubble's fade in schematic.css

/** How the page is scrolling: `speed` from 0 to 1 as of `at` (ms), and which way. */
interface Meter { speed: number; dir: number; at: number }

/** Plays a move from its start. With reduced motion it plays `calm` in its place, or nothing when there is none. */
const move = (el: HTMLElement | null, frames: Keyframe[], ms: number, calm?: Keyframe[]) => {
  const play = matchMedia(STILL).matches ? calm : frames
  if (el && play) el.animate(play, { duration: ms, easing: 'ease-out' })
}
/** Turns the avatar to the middle of whatever `selector` finds. */
const glance = (selector: string) => {
  const box = document.querySelector(selector)?.getBoundingClientRect()
  if (box) lookAt(box.left + box.width / 2, box.top + box.height / 2)
}
const onScreen = (selector: string) => {
  const box = document.querySelector(selector)?.getBoundingClientRect()
  return !!box && box.bottom > 0 && box.top < innerHeight
}

/** Lifts the avatar in a trot while the page scrolls, and keeps `meter` saying how fast and which way it is going. */
function useScroll(box: RefObject<HTMLElement | null>, meter: RefObject<Meter>) {
  useEffect(() => {
    const el = box.current
    if (!el) return
    const still = matchMedia(STILL).matches
    let kick = 0, lastY = scrollY, lastAt = performance.now(), raf = 0
    const step = (now: number) => {
      kick *= 0.9
      const moving = kick > REST_BELOW
      el.style.translate = moving ? `0 ${(-Math.abs(Math.sin(now / 90)) * kick).toFixed(1)}px` : ''
      raf = moving ? requestAnimationFrame(step) : 0
    }
    const onScroll = () => {
      const now = performance.now(), dy = scrollY - lastY, was = meter.current
      // eased, so one jumpy scroll event does not read as a sprint
      meter.current = { speed: fading(was.speed, now - was.at) * 0.6 + pace(dy, now - lastAt) * 0.4, dir: Math.sign(dy) || was.dir, at: now }
      lastY = scrollY
      lastAt = now
      if (still) return
      kick = Math.min(KICK_MAX, kick + Math.abs(dy) * KICK_PER_PX)
      if (!raf) raf = requestAnimationFrame(step)
    }
    addEventListener('scroll', onScroll, { passive: true })
    return () => {
      removeEventListener('scroll', onScroll)
      cancelAnimationFrame(raf)
    }
  }, [box, meter])
}

interface Props {
  /** On the home page, where there are stops, eyes and music to notice. */
  home: boolean
  /** What the server rendered for the music, or null when the page has none. */
  listening: Listening | null
}

export default function Pal({ home, listening }: Props) {
  const shop = useShop()
  const box = useRef<HTMLDivElement>(null), body = useRef<HTMLButtonElement>(null), gain = useRef<HTMLSpanElement>(null)
  // `lift` is how far, in px, the bubble is raised to clear a stop's caption (liftOver in mood.ts)
  const [say, setSay] = useState({ text: '', on: false, lift: 0 })
  const [place, setPlace] = useState('')
  const [eyes, setEyes] = useState(false)
  const meter = useRef<Meter>({ speed: 0, dir: 1, at: 0 })
  const facts = useRef({ stop: '', eyes: false, unpaid: false })
  const paidAt = useRef(-PAID_FOR), hide = useRef(0), coins = useRef<number | null>(null)

  useScroll(box, meter)

  const speak = useCallback((text: string, lift = 0) => {
    setSay({ text, on: true, lift })
    clearTimeout(hide.current)
    hide.current = window.setTimeout(() => {
      // the words stay while the bubble fades, then go, so a screen reader does not find an old line and hears a repeat
      setSay(shown => ({ ...shown, on: false }))
      hide.current = window.setTimeout(() => setSay(shown => ({ ...shown, text: '' })), FADE_MS)
    }, SAY_FOR)
  }, [])
  useEffect(() => () => clearTimeout(hide.current), [])

  // What it notices on the home page. The worn avatar is read from the store, so a change of avatar needs no new watch.
  useEffect(() => {
    if (!home) return
    const spoken = new Set<string>()
    const once = (key: string, text: string | undefined, lift = 0) => {
      if (!text || spoken.has(key)) return false
      spoken.add(key)
      speak(text, lift)
      return true
    }
    // a stop keeps its step caption just above the avatar, where the bubble would go
    const overCaption = (id: string) => {
      const pal = box.current?.getBoundingClientRect(), caption = document.getElementById(id)?.querySelector('.steps')?.getBoundingClientRect()
      return pal ? liftOver(pal, caption ?? null, innerHeight) : 0
    }
    let seen: Seen = { id: '', secs: 0 }, stutterAt = -STUTTER_EVERY
    const watch = () => {
      if (document.hidden) return
      const avatar = getShop().avatar, now = performance.now()
      const boxes = PLACES.flatMap(id => {
        const rect = document.getElementById(id)?.getBoundingClientRect()
        return rect ? [{ id, top: rect.top, bottom: rect.bottom }] : []
      })
      seen = settle(seen, placeAt(boxes, innerHeight), LOOK_EVERY)
      if (seen.secs >= SETTLE) {
        setPlace(seen.id)
        // the scene of a stop fills the screen, so that is where it looks
        if (once(`${avatar} at ${seen.id}`, lineFor(avatar, seen.id), overCaption(seen.id))) lookAt(innerWidth / 2, innerHeight * 0.4)
      }
      const { speed, at } = meter.current
      if (avatar === 'static' && fading(speed, now - at) > GLITCH_AT && now - stutterAt > STUTTER_EVERY) {
        stutterAt = now
        speak(TOO_FAST)
      }
    }
    const onDid = (event: Event) => {
      if (!(event instanceof CustomEvent)) return
      const avatar = getShop().avatar
      if (event.detail === 'eyes') {
        setEyes(true)
        if (!onScreen('.awards-stage')) return
        speak(eyesLine(avatar))
        glance('.awards-stage')
        if (avatar !== 'blindfold') move(body.current, FLINCH, FLINCH_MS)
      }
      if (event.detail === 'repeat') {
        const song = (polled() ?? listening)?.tracks[0]
        // the badge opens on every hover, so it only names a song once
        if (song && once(`${avatar} hears ${song.name} ${song.playing}`, songLine(avatar, song))) glance('.m-badge')
      }
    }
    const timer = setInterval(watch, LOOK_EVERY * 1000)
    addEventListener(DID, onDid)
    return () => {
      clearInterval(timer)
      removeEventListener(DID, onDid)
    }
  }, [home, listening, speak])

  useEffect(() => {
    facts.current = { stop: place, eyes: eyes && place === 'awards', unpaid: STOP_IDS.includes(place) && shop.earned[place] !== today() }
    repaintPets() // standing still, Blindfold's band only moves when it is drawn again
  }, [place, eyes, shop.earned])

  useEffect(() => {
    // the store's own count, not this render's: while the page hydrates, the render still shows the server's
    const now = getShop().coins, before = coins.current ?? now
    coins.current = now
    if (now <= before) return
    paidAt.current = performance.now()
    if (gain.current) gain.current.textContent = `+${now - before}`
    move(gain.current, RISE, RISE_MS, SHOW)
    move(body.current, HOP, HOP_MS)
  }, [shop.coins])

  const mood = useCallback((): Mood => {
    const now = performance.now(), { speed, dir, at } = meter.current, song = (polled() ?? listening)?.tracks[0]
    return { ...facts.current, playing: song ? song.playing : null, speed: fading(speed, now - at), dir, paid: now - paidAt.current < PAID_FOR }
  }, [listening])

  const name = AVATARS.find(avatar => avatar.id === shop.avatar)?.name ?? 'Your avatar'
  return (
    <div className="sh-pal" ref={box}>
      <p className={say.on ? 'sh-say on' : 'sh-say'} role="status" style={{ '--lift': `${say.lift}px` } as CSSProperties}>{say.text}</p>
      <span className="sh-gain" ref={gain} aria-hidden="true" />
      <button type="button" className="sh-pal-body" ref={body} aria-label={`${name}, your avatar. Press to make it bounce`} onClick={() => move(body.current, HOP, HOP_MS, BLINK)}>
        <Pet id={shop.avatar} mood={home ? mood : undefined} />
      </button>
    </div>
  )
}
