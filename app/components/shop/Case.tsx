'use client'

// The glass display cases: one for the avatar being worn, one for all nine. The glass is LiquidGlass (WebGL), which
// wants everything in a case as a direct child of its root. So the layers are stacked in one CSS grid instead of
// nested: a backdrop, the avatar canvases, a sheet of glass that carries the labels, and glass rods between the bays.
// Until the library has started, or if it cannot, the glass is the plain translucent panels in shop.css.
import { useCallback, useEffect, useRef, type ReactNode, type RefObject } from 'react'
import { AVATARS } from '@/lib/shop/catalog'
import { spinPet } from '@/lib/shop/pets'
import { buyAvatar, wear, type ShopState } from '@/lib/shop/state'
import { update } from '@/lib/shop/store'
import type { LiquidGlassInstance } from '@/lib/vendor/liquidglass'
import Pet from './Pet'

const SHEET = { refraction: 0.7, chromAberration: 0.08, edgeHighlight: 0.18, specular: 0.25, shadowOpacity: 0.35, shadowSpread: 14 }
const ROD = { refraction: 0.9, chromAberration: 0.1, edgeHighlight: 0.25, specular: 0.3, shadowOpacity: 0.2, shadowSpread: 6 }
const RODS = ['v1', 'v2', 'h1', 'h2'] // two upright and two level, placed by shop.css
const COLUMNS = 3

/** Starts the glass on a case once it is on the page. Returns what to call when one of its canvases was repainted. */
function useGlass(root: RefObject<HTMLDivElement | null>) {
  const glass = useRef<LiquidGlassInstance | null>(null)
  useEffect(() => {
    const el = root.current
    if (!el) return
    let alive = true
    const start = async () => {
      const { LiquidGlass } = await import('@/lib/vendor/liquidglass')
      await document.fonts.ready // the library redraws the labels itself, and would use a system font if ours were not in yet
      if (!alive) return
      // the sizes come from shop.css, which makes them smaller on a phone
      const css = getComputedStyle(el), size = (name: string) => parseFloat(css.getPropertyValue(name))
      const sheet = { ...SHEET, cornerRadius: size('--round'), zRadius: size('--bevel') }, rod = { ...ROD, cornerRadius: size('--thick') / 2, zRadius: size('--thick') / 2 }
      const panels = [...el.querySelectorAll<HTMLElement>(':scope > .sh-glass')]
      for (const panel of panels) panel.dataset.config = JSON.stringify(panel.classList.contains('sh-rod') ? rod : sheet)
      const instance = await LiquidGlass.init({ root: el, glassElements: panels })
      if (!alive) { instance.destroy(); return }
      glass.current = instance
      el.classList.add('lit')
    }
    start().catch(error => console.warn('The glass could not start, so the plain panels stay.', error))
    return () => {
      alive = false
      glass.current?.destroy()
      glass.current = null
      el.classList.remove('lit')
    }
  }, [root])
  return useCallback((canvas: HTMLCanvasElement) => glass.current?.markChanged(canvas), [])
}

interface CaseProps {
  className: string
  /** Changes when the page colour does. */
  tint: string
  /** The avatars inside, each with its grid cell if the case has more than one. */
  pets: { id: string; area?: string }[]
  rods?: boolean
  children: ReactNode
}

function GlassCase({ className, tint, pets, rods = false, children }: CaseProps) {
  const root = useRef<HTMLDivElement>(null)
  const painted = useGlass(root)
  return (
    <div className={`sh-case ${className}`} ref={root}>
      {/* LiquidGlass captures the backdrop once and keeps it. A new key gives it a fresh one when the page colour changes. */}
      <div className="sh-backdrop" key={tint} />
      {pets.map(pet => <Pet key={pet.area ?? 'only'} id={pet.id} style={pet.area ? { gridArea: pet.area } : undefined} painted={painted} />)}
      <div className="sh-sheet sh-glass">{children}</div>
      {rods && RODS.map(side => <i key={side} className={`sh-rod sh-glass ${side}`} />)}
    </div>
  )
}

export default function Case({ shop, say }: { shop: ShopState; say: (note: string) => void }) {
  const tint = shop.accent ?? 'luck'
  const wearing = AVATARS.find(avatar => avatar.id === shop.avatar) ?? AVATARS[0]
  const buy = (id: string, name: string) => {
    update(current => buyAvatar(current, id))
    spinPet(id)
    say(`${name} is with you now.`)
  }
  const putOn = (id: string) => {
    update(current => wear(current, id))
    spinPet(id)
  }
  return (
    <div className="sh-wardrobe">
      <GlassCase className="sh-mine" tint={tint} pets={[{ id: wearing.id }]}>
        <div className="sh-bay">
          <div className="sh-tag"><em>Wearing now</em><b>{wearing.name}</b><span>{wearing.what}</span></div>
        </div>
      </GlassCase>
      <GlassCase className="sh-all" tint={tint} rods pets={AVATARS.map((avatar, i) => ({ id: avatar.id, area: `${Math.floor(i / COLUMNS) + 1} / ${(i % COLUMNS) + 1}` }))}>
        <ul className="sh-avatars">
          {AVATARS.map(({ id, name, what, price }) => {
            const owned = shop.avatars.includes(id), on = shop.avatar === id
            return (
              <li key={id} className={on ? 'sh-bay on' : 'sh-bay'}>
                <div className="sh-tag">
                  <b>{name}</b>
                  <span>{what}</span>
                  {owned
                    ? <button type="button" aria-pressed={on} aria-label={on ? `Wearing ${name}` : `Wear ${name}`} onClick={() => putOn(id)}>{on ? 'Wearing' : 'Wear'}</button>
                    : <button type="button" disabled={shop.coins < price} aria-label={`Buy ${name} for ${price} coins`} onClick={() => buy(id, name)}>Buy · {price}</button>}
                </div>
              </li>
            )
          })}
        </ul>
      </GlassCase>
    </div>
  )
}
