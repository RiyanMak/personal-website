'use client'

// The capsule machine. Most turns drop one of Riyan's picks; about one in six drops an unlock or an avatar.
import { useEffect, useRef, useState } from 'react'
import { DUPE_BACK, PULL_COST } from '@/lib/shop/catalog'
import { spinPet } from '@/lib/shop/pets'
import { pull, type Prize, type ShopState } from '@/lib/shop/state'
import { getShop, update } from '@/lib/shop/store'

// where the capsules sit in the globe, in the drawing's own units
const BALLS = [[66, 134], [94, 136], [122, 134], [150, 136], [176, 132], [80, 109], [108, 110], [136, 109], [163, 107], [100, 84], [130, 83]]
const BALL_R = 13
const TURNING = 750, DROPPING = 750 // ms, matching the animations in shop.css
const wait = (ms: number) => new Promise(done => setTimeout(done, ms))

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

export default function Machine({ shop }: { shop: ShopState }) {
  const [phase, setPhase] = useState<'rest' | 'turning' | 'drop'>('rest')
  const [prize, setPrize] = useState<Prize | null>(null)
  const [rare, setRare] = useState(false)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  async function turn() {
    if (phase !== 'rest') return
    // the luck is decided now and the turn is settled when the capsule lands, on whatever the shop holds by then
    const rolled = [Math.random(), Math.random()]
    const replay = () => { let i = 0; return () => rolled[i++ % rolled.length] }
    const preview = pull(getShop(), replay())
    if (!preview) return
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setRare(preview.prize.kind !== 'pick')
      setPhase('turning')
      await wait(TURNING)
      if (!mounted.current) return // left mid-turn: nothing has been charged
      setPhase('drop')
      await wait(DROPPING)
      if (!mounted.current) return
    }
    const result = pull(getShop(), replay())
    if (result) {
      update(() => result.state)
      setPrize(result.prize)
      if (result.prize.kind === 'avatar') spinPet(result.prize.item.id)
    }
    setPhase('rest')
  }

  const busy = phase !== 'rest', short = shop.coins < PULL_COST
  return (
    <section className="sh-booth" aria-labelledby="sh-machine">
      <h2 id="sh-machine">The machine</h2>
      <svg className={`sh-machine ${phase}`} viewBox="0 0 240 320" aria-hidden="true">
        <circle cx="120" cy="96" r="84" />
        <g>
          {BALLS.map(([x, y], i) => (
            <g key={i} className={i % 4 === 1 ? 'ball hot' : 'ball'}>
              <circle cx={x} cy={y} r={BALL_R} />
              <path d={`M${x - BALL_R} ${y}h${BALL_R * 2}`} transform={`rotate(${(i * 47) % 180} ${x} ${y})`} />
            </g>
          ))}
        </g>
        <rect className="solid" x="34" y="150" width="172" height="128" rx="10" />
        <text x="46" y="202">カプセル</text>
        <g className="crank"><circle cx="120" cy="198" r="24" /><rect className="solid" x="112" y="172" width="16" height="52" rx="8" /></g>
        <rect x="178" y="185" width="6" height="26" rx="3" />
        <rect x="82" y="236" width="76" height="32" rx="8" />
        <g className={rare ? 'prize rare' : 'prize'}><circle cx="120" cy="252" r="12" /><path d="M108 252h24" /></g>
        <path d="M56 278v34M184 278v34M40 312h160" />
      </svg>
      <button type="button" className="sh-go" disabled={busy || short} onClick={turn}>Turn the crank · {PULL_COST} coins</button>
      {short && !busy && <p className="sh-short">Out of coins. Explore the home page to earn more.</p>}
      <div role="status"><Card prize={prize} /></div>
    </section>
  )
}
