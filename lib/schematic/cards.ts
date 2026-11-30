// The card section, after lusion.co/about's: the heading rides up and out while one card back rises into it; the stack
// fans, then spreads with each card at its own angle; they turn over left to right, land a little askew and settle;
// and the row they end in keeps floating.
// One GSAP timeline, scrubbed by ScrollTrigger over the section (timeline time equals section progress, 0 to 1). The
// floating runs on the clock instead, from the engine's frame, on the inner element the timeline only turns about Y.

import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { $, $$ } from './dom'
import { eInOut, seg, sm } from './kit'

gsap.registerPlugin(ScrollTrigger)

const LIFT = 26 // how far a card rises at the middle of its turn, in pixels
const NEARER = 90 // and how far it comes towards the reader
const bump = (p: number) => Math.sin(Math.PI * eInOut(p))
// each card's own lean once the four spread apart, in degrees about the upright axis, the level axis and the screen
const LEAN = [
  { rotationY: -22, rotationX: 9, rotation: -4 },
  { rotationY: -9, rotationX: -6, rotation: 2 },
  { rotationY: 11, rotationX: 7, rotation: -2 },
  { rotationY: 23, rotationX: -8, rotation: 4 },
]
const SQUARE = { rotationY: 0, rotationX: 0, rotation: 0 }

export function createCards(section: HTMLElement) {
  const deck = $('.deck', section)
  const cards = $$('.pcard', section)
  const inners = cards.map(card => $('.inner', card))
  const head = $('.deck-head', section), lines = [$('.l1', head), $('.l2', head)]
  const drift = inners.map(inner => ({
    y: gsap.quickSetter(inner, 'y', 'px'),
    tip: gsap.quickSetter(inner, 'rotationX', 'deg'),
    roll: gsap.quickSetter(inner, 'rotation', 'deg'),
  }))
  let timeline: gsap.core.Timeline | null = null
  let K = 0.81
  let height = 350

  const flipAt = (i: number) => (0.66 + i * 0.065) * K

  function kill() {
    timeline?.scrollTrigger?.kill()
    timeline?.kill()
    timeline = null
  }

  return {
    flipAt,
    get K() { return K },
    get height() { return height },

    /** Sizes the cards for the viewport and rebuilds the timeline. */
    layout(W: number, H: number, phone: boolean, length: number) {
      kill()
      // Four across where each card is wide enough for its list, two rows of two where it would not be, and four
      // across again on a window too low for two rows (a phone held sideways).
      const low = H < 560 && W > H
      const two = !low && (phone || W < 900)
      const gap = two ? 12 : low ? 10 : 22
      const cw = two ? Math.min(phone ? 180 : 250, (W - 44) / 2) : Math.min(250, (W - (low ? 24 + 3 * gap : 96 + 66)) / 4)
      // the deck is centred 52% down; above it the top bar and its fade (72 px, with the float and tilt), below it
      // the edge of the screen
      const room = 2 * Math.min(0.52 * H - 72, 0.48 * H - 6)
      const ch = Math.min(cw * (cw < 200 ? 1.6 : 1.4), two ? (room - gap) / 2 : room)
      height = ch
      deck.style.setProperty('--cw', `${cw.toFixed(1)}px`)
      deck.style.setProperty('--ch', `${ch.toFixed(1)}px`)
      // a face that cannot hold its list gives up the decorative foot and some padding
      deck.classList.remove('tight')
      deck.classList.toggle('tight', $$('.face', section).some(face => face.scrollHeight > face.clientHeight + 1))
      K = Math.min(0.99, (2.8 * H) / length) // the moves fill the first 2.8 screens; the rest holds the floating row

      gsap.set(cards, { xPercent: -50, yPercent: -50, transformPerspective: 1100 })
      gsap.set(inners, { transformPerspective: 1100 })
      const tl = gsap.timeline({ scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: true } })
      const later = { immediateRender: false }

      // the heading goes up as if scrolled past, its two lines easing apart
      tl.fromTo(head, { y: 0 }, { y: -H * 0.95, ease: 'none', duration: 0.3 * K }, 0.04 * K)
      lines.forEach((line, i) => tl.fromTo(line, { x: 0 }, { x: (i ? 0.07 : -0.07) * W, ease: 'power1.in', duration: 0.3 * K }, 0.04 * K))

      cards.forEach((card, i) => {
        const o = i - 1.5
        const flat = { x: 0, y: 0, ...SQUARE }
        const fan = { x: o * cw * (phone ? 0.2 : 0.36), y: Math.abs(o) * 10, rotation: o * (phone ? 4.5 : 11), rotationY: -o * 13, rotationX: 7 }
        const spread = {
          x: two ? ((i % 2) - 0.5) * (cw + gap) : o * (cw + gap),
          y: two ? (Math.floor(i / 2) - 0.5) * (ch + gap) : 0,
          ...LEAN[i],
        }
        // one back rises, tipped away, and stands up as it arrives
        tl.fromTo(card, { ...flat, y: H * 0.85, rotationX: 40 }, { ...flat, ease: 'power2.out', duration: 0.2 * K }, 0.1 * K)
        tl.fromTo(card, flat, { ...fan, ...later, ease: 'power2.inOut', duration: 0.15 * K }, 0.32 * K)
        tl.fromTo(card, fan, { ...spread, ...later, ease: 'power2.inOut', duration: 0.14 * K }, 0.5 * K)
        // the turn: up and towards the reader, over, and down square
        tl.fromTo(card, { y: spread.y, z: 0 }, { y: spread.y - LIFT, z: NEARER, ...later, ease: bump, duration: 0.1 * K }, flipAt(i))
        tl.fromTo(inners[i], { rotationY: 0 }, { rotationY: 180, ...later, ease: 'power2.inOut', duration: 0.1 * K }, flipAt(i))
        tl.fromTo(card, { ...LEAN[i] }, { ...SQUARE, ...later, ease: 'power2.out', duration: 0.13 * K }, flipAt(i))
      })
      tl.set({}, {}, 1)
      timeline = tl
      ScrollTrigger.refresh()
    },

    /** Face up, the row never quite stops: each card bobs and tips, out of step with the others. */
    float(t: number, progress: number) {
      drift.forEach((card, i) => {
        const k = sm(seg(progress, flipAt(i) + 0.09 * K, flipAt(i) + 0.15 * K))
        card.y(Math.sin(t * 1.1 + i * 1.7) * 7 * k)
        card.tip(Math.sin(t * 0.9 + i * 2.3) * 7 * k)
        card.roll(Math.sin(t * 0.7 + i) * 1.3 * k)
      })
    },

    /** Where each card's centre sits, relative to the middle of the deck. */
    positions: () => cards.map(card => ({ x: Number(gsap.getProperty(card, 'x')), y: Number(gsap.getProperty(card, 'y')) })),
    flipped: (i: number) => Number(gsap.getProperty(inners[i], 'rotationY')) > 90,

    destroy() {
      kill()
      gsap.set([...cards, ...inners, head, ...lines], { clearProps: 'all' })
      deck.classList.remove('tight')
    },
  }
}
