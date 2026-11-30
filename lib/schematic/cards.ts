// The card section: one card rises, fans into four, spreads to a row (two by two on phones) and flips.
// One GSAP timeline, scrubbed by ScrollTrigger over the section. Timeline time equals section progress, 0 to 1.

import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { $, $$ } from './dom'
import { eInOut } from './kit'

gsap.registerPlugin(ScrollTrigger)

const LIFT = 26 // how far a card rises at the middle of its flip, in pixels
const bump = (p: number) => Math.sin(Math.PI * eInOut(p))

export function createCards(section: HTMLElement) {
  const deck = $('.deck', section)
  const cards = $$('.pcard', section)
  const inners = cards.map(card => $('.inner', card))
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
      const cw = phone ? Math.min(180, (W - 44) / 2) : Math.min(250, (W - 96 - 66) / 4)
      const ch = cw * (phone ? 1.5 : 1.4)
      height = ch
      deck.style.setProperty('--cw', `${cw.toFixed(1)}px`)
      deck.style.setProperty('--ch', `${ch.toFixed(1)}px`)
      K = Math.min(0.99, (2.8 * H) / length) // the moves fill the first 2.8 screens; the rest holds the flipped row

      gsap.set(cards, { xPercent: -50, yPercent: -50 })
      gsap.set(inners, { transformPerspective: 1100 })
      const tl = gsap.timeline({ scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: true } })
      cards.forEach((card, i) => {
        const o = i - 1.5
        const fan = { x: o * cw * 0.34, y: Math.abs(o) * 10, rotation: o * 11 }
        const grid = {
          x: phone ? ((i % 2) - 0.5) * (cw + 12) : o * (cw + 22),
          y: phone ? (Math.floor(i / 2) - 0.5) * (ch + 12) : 0,
          rotation: 0,
        }
        const later = { immediateRender: false }
        tl.fromTo(card, { x: 0, y: H * 0.85, rotation: 0 }, { x: 0, y: 0, rotation: 0, ease: 'power2.out', duration: 0.18 * K }, 0.12 * K)
        tl.fromTo(card, { x: 0, y: 0, rotation: 0 }, { ...fan, ...later, ease: 'power2.inOut', duration: 0.15 * K }, 0.32 * K)
        tl.fromTo(card, fan, { ...grid, ...later, ease: 'power2.inOut', duration: 0.14 * K }, 0.5 * K)
        tl.fromTo(card, grid, { y: grid.y - LIFT, rotation: 5 * Math.sign(o), ...later, ease: bump, duration: 0.09 * K }, flipAt(i))
        tl.fromTo(inners[i], { rotationY: 0 }, { rotationY: 180, ...later, ease: 'power2.inOut', duration: 0.09 * K }, flipAt(i))
      })
      tl.set({}, {}, 1)
      timeline = tl
      ScrollTrigger.refresh()
    },

    /** Where each card's centre sits, relative to the middle of the deck. */
    positions: () => cards.map(card => ({ x: Number(gsap.getProperty(card, 'x')), y: Number(gsap.getProperty(card, 'y')) })),
    flipped: (i: number) => Number(gsap.getProperty(inners[i], 'rotationY')) > 90,

    destroy() {
      kill()
      gsap.set([...cards, ...inners], { clearProps: 'all' })
    },
  }
}
