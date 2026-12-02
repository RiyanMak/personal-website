'use client'

// The avatar the visitor wears, in the corner of the screen, trotting while the page scrolls. On the home page it only
// shows up once they have been to the shop, and there it is a link back to it.
import { lazy, Suspense, useEffect, useRef } from 'react'
import { SITE } from '@/lib/schematic/content'
import { AVATARS } from '@/lib/shop/catalog'
import { useShop } from '@/lib/shop/store'

const Pet = lazy(() => import('./Pet')) // the drawing code is only fetched for a visitor who has a companion

const KICK_MAX = 14 // px the trot can lift it
const KICK_PER_PX = 0.08
const REST_BELOW = 0.2

export default function Companion({ home = false }: { home?: boolean }) {
  const shop = useShop()
  const box = useRef<HTMLElement | null>(null)
  const shown = !home || shop.visited

  useEffect(() => {
    const el = box.current
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let kick = 0, lastY = scrollY, raf = 0
    const step = (now: number) => {
      kick *= 0.9
      const moving = kick > REST_BELOW
      el.style.translate = moving ? `0 ${(-Math.abs(Math.sin(now / 90)) * kick).toFixed(1)}px` : ''
      raf = moving ? requestAnimationFrame(step) : 0
    }
    const onScroll = () => {
      kick = Math.min(KICK_MAX, kick + Math.abs(scrollY - lastY) * KICK_PER_PX)
      lastY = scrollY
      if (!raf) raf = requestAnimationFrame(step)
    }
    addEventListener('scroll', onScroll, { passive: true })
    return () => {
      removeEventListener('scroll', onScroll)
      cancelAnimationFrame(raf)
    }
  }, [shown])

  if (!shown) return null
  const pet = <Suspense fallback={null}><Pet id={shop.avatar} /></Suspense>
  const name = AVATARS.find(avatar => avatar.id === shop.avatar)?.name ?? 'Your avatar'
  return home
    ? <a className="sh-pal" href={SITE.shop} aria-label={`${name}, your avatar. Open the shop`} ref={el => { box.current = el }}>{pet}</a>
    : <div className="sh-pal" aria-hidden="true" ref={el => { box.current = el }}>{pet}</div>
}
