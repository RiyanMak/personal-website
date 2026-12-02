'use client'

// The avatars: the one being worn stands alone on a stage, as a 3D figure (lib/shop/figure3d.ts), and the nine are a
// grid of frosted cards under it. Where the browser has no WebGL the figure is the flat drawing the cards use.
import { useEffect, useRef, useState } from 'react'
import { AVATARS } from '@/lib/shop/catalog'
import type { Figure } from '@/lib/shop/figure3d'
import { spinPet } from '@/lib/shop/pets'
import { buyAvatar, wear, type ShopState } from '@/lib/shop/state'
import { update } from '@/lib/shop/store'
import Pet from './Pet'

/** The worn avatar's 3D figure on `canvas`. Returns how to spin it, and whether it could not start. */
function useFigure(id: string, tint: string | null) {
  const canvas = useRef<HTMLCanvasElement>(null), figure = useRef<Figure | null>(null), shown = useRef(id)
  const [state, setState] = useState<'loading' | 'live' | 'flat'>('loading')
  useEffect(() => {
    const el = canvas.current
    if (!el) return
    let alive = true
    import('@/lib/shop/figure3d').then(({ createFigure }) => {
      if (!alive) return
      figure.current = createFigure(el, () => shown.current)
      setState('live')
    }).catch(error => {
      console.warn('The 3D figure could not start, so the avatar is drawn flat.', error)
      if (alive) setState('flat')
    })
    return () => {
      alive = false
      figure.current?.dispose()
      figure.current = null
    }
  }, [])
  useEffect(() => {
    shown.current = id
    figure.current?.refresh()
  }, [id, tint])
  return { canvas, state, spin: () => figure.current?.spin() }
}

export default function Avatars({ shop, say }: { shop: ShopState; say: (note: string) => void }) {
  const wearing = AVATARS.find(avatar => avatar.id === shop.avatar) ?? AVATARS[0]
  const { canvas, state, spin } = useFigure(wearing.id, shop.accent)
  const turn = (id: string) => {
    spinPet(id)
    if (id === shop.avatar) spin()
  }
  const buy = (id: string, name: string) => {
    update(current => buyAvatar(current, id))
    spinPet(id)
    spin()
    say(`${name} is with you now.`)
  }
  const putOn = (id: string) => {
    update(current => wear(current, id))
    spinPet(id)
    spin()
  }
  return (
    <>
      <section className="sh-hero" aria-labelledby="sh-wearing">
        <div className="sh-stand">
          {state === 'flat'
            ? <Pet id={wearing.id} />
            : <canvas ref={canvas} className={state === 'live' ? 'sh-figure live' : 'sh-figure'} aria-hidden="true" />}
        </div>
        <div className="sh-worn">
          <em>Wearing now</em>
          <h2 id="sh-wearing">{wearing.name}</h2>
          <p>{wearing.what}</p>
          <p className="sh-hint">It follows you around the site and trots along as you scroll. Press it to spin it, or drag it round.</p>
        </div>
      </section>

      <section aria-labelledby="sh-avatars">
        <h2 id="sh-avatars">Avatars <small>{shop.avatars.length} of {AVATARS.length}</small></h2>
        <ul className="sh-avatars">
          {AVATARS.map(({ id, name, what, price }) => {
            const owned = shop.avatars.includes(id), on = shop.avatar === id
            return (
              // a press anywhere on a tile spins its avatar, which is only for fun: nothing a keyboard needs to reach
              <li key={id} className={on ? 'sh-tile on' : 'sh-tile'} onClick={() => turn(id)}>
                <div className="sh-pose"><Pet id={id} /></div>
                <b>{name}</b>
                <span>{what}</span>
                {owned
                  ? <button type="button" aria-pressed={on} aria-label={on ? `Wearing ${name}` : `Wear ${name}`} onClick={() => putOn(id)}>{on ? 'Wearing' : 'Wear'}</button>
                  : <button type="button" disabled={shop.coins < price} aria-label={`Buy ${name} for ${price} coins`} onClick={() => buy(id, name)}>Buy · {price}</button>}
              </li>
            )
          })}
        </ul>
      </section>
    </>
  )
}
