'use client'

// The capsule machine. Most turns drop one of Riyan's picks; about one in six drops an unlock or an avatar.
// The machine itself is a 3D scene (lib/shop/machine3d.ts), loaded after the page. Where the browser has no WebGL
// there is no machine to look at, and the crank still works.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { DUPE_BACK, PULL_COST } from '@/lib/shop/catalog'
import type { Machine as Machine3d } from '@/lib/shop/machine3d'
import { spinPet } from '@/lib/shop/pets'
import { pull, type Prize, type ShopState } from '@/lib/shop/state'
import { getShop, update } from '@/lib/shop/store'

function Card({ prize }: { prize: Prize | null }) {
  if (!prize) {
    return <p className="sh-card rest">Each turn costs {PULL_COST} coins. Most capsules hold one of my picks. About one in six holds an unlock or an avatar, and the fifth turn in a row without one always does.</p>
  }
  if (prize.kind === 'pick') {
    return (
      <article className="sh-card common">
        <header><span>{prize.pick.kind}</span><span className="sh-glyph">{prize.pick.glyph}</span></header>
        <h3>{prize.pick.name}</h3>
        <p>Placeholder. The real pick goes here.</p>
        <footer>{prize.dupe ? `You had this one. ${DUPE_BACK} coin back.` : 'New on the shelf.'}</footer>
      </article>
    )
  }
  return (
    <article className="sh-card rare">
      <header><span>{prize.kind === 'avatar' ? 'Rare avatar' : 'Rare unlock'}</span><span className="sh-glyph">★</span></header>
      <h3>{prize.item.name}</h3>
      <p>{prize.item.what}</p>
      <footer>{prize.kind === 'avatar' ? 'Wearing it now.' : 'Unlocked. It is in the list.'}</footer>
    </article>
  )
}

interface Props {
  shop: ShopState
  /** Shown beside the machine, under what it dropped. */
  children: ReactNode
}

export default function Machine({ shop, children }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null), machine = useRef<Machine3d | null>(null)
  const [scene, setScene] = useState<'loading' | 'live' | 'none'>('loading')
  const [busy, setBusy] = useState(false)
  // the count makes each drop a new card, so its entrance plays again
  const [drop, setDrop] = useState<{ prize: Prize; n: number } | null>(null)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    const el = canvas.current
    if (!el) return
    let alive = true // this run of the effect: in development React runs it twice
    import('@/lib/shop/machine3d').then(({ createMachine }) => {
      if (!alive) return
      machine.current = createMachine(el)
      setScene('live')
    }).catch(error => {
      console.warn('The 3D machine could not start, so the crank works without it.', error)
      if (alive) setScene('none')
    })
    return () => {
      alive = false
      mounted.current = false
      machine.current?.dispose()
      machine.current = null
    }
  }, [])
  // the machine wears the page's colour, which the colour unlock changes
  useEffect(() => machine.current?.recolour(), [shop.accent])

  async function turn() {
    if (busy) return
    // the luck is decided now and the turn is settled when the capsule opens, on whatever the shop holds by then
    const rolled = [Math.random(), Math.random()]
    const replay = () => { let i = 0; return () => rolled[i++ % rolled.length] }
    const preview = pull(getShop(), replay())
    if (!preview) return
    setBusy(true)
    await machine.current?.turn(preview.prize.kind !== 'pick')
    if (!mounted.current) return // left mid-turn: nothing has been charged
    const result = pull(getShop(), replay())
    if (result) {
      const { prize } = result
      update(() => result.state)
      setDrop(last => ({ prize, n: (last?.n ?? 0) + 1 }))
      if (prize.kind === 'avatar') spinPet(prize.item.id)
    }
    setBusy(false)
  }

  const short = shop.coins < PULL_COST
  return (
    <div className="sh-floor">
      <section className="sh-tile sh-booth" aria-labelledby="sh-machine">
        <h2 id="sh-machine">The machine</h2>
        {scene !== 'none' && <canvas ref={canvas} className={scene === 'live' ? 'sh-machine live' : 'sh-machine'} aria-hidden="true" />}
        <button type="button" className="sh-go" disabled={busy || short} onClick={turn}>Turn the crank · {PULL_COST} coins</button>
        {short && !busy && <p className="sh-short">Out of coins. Explore the home page to earn more.</p>}
      </section>
      <div className="sh-side">
        <div className="sh-drop" role="status"><Card key={drop?.n ?? 0} prize={drop?.prize ?? null} /></div>
        {children}
      </div>
    </div>
  )
}
