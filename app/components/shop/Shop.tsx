'use client'

// The shop page (/shop). Nothing is for sale: coins come from exploring the home page, and buy avatars, changes to the
// site and turns of the capsule machine. Ported from design/prototypes/capsule-shop-liquid.html.
import { useEffect, useState } from 'react'
import { ENTRANCE_SEEN } from '@/lib/schematic/content'
import { ACCENTS, AVATARS, MUSIC_TASK, PICKS, PITY, TASKS, UNLOCKS, type Accent, type Item } from '@/lib/shop/catalog'
import { repaintPets } from '@/lib/shop/pets'
import { buyUnlock, locked, pickAccent, type ShopState } from '@/lib/shop/state'
import { today, update, useShop } from '@/lib/shop/store'
import Case from './Case'
import Companion from './Companion'
import Machine from './Machine'
import Pet from './Pet'

const HOME = '/'
const NOTE_FOR = 3200 // ms a note stays up

// The home page plays its entrance when this tab has not seen it, so forgetting that is all a replay takes.
function forgetEntrance() {
  try { sessionStorage.removeItem(ENTRANCE_SEEN) } catch { /* no storage: the home page decides for itself */ }
}

function choose(accent: Accent) {
  document.documentElement.dataset.accent = accent // before the save, so the glass captures its backdrop in the new colour
  update(current => pickAccent(current, accent))
  repaintPets() // under reduced motion nothing else would redraw the avatars that wear the page's colour
}

function Unlock({ item, shop, say }: { item: Item; shop: ShopState; say: (note: string) => void }) {
  const buy = () => {
    update(current => buyUnlock(current, item.id))
    say(`${item.name} unlocked.`)
  }
  return (
    <li data-needs={item.id}>
      <b>{item.name}</b>
      <span>{item.what}</span>
      {!shop.owned.includes(item.id)
        ? <button type="button" disabled={shop.coins < item.price} aria-label={`Buy ${item.name} for ${item.price} coins`} onClick={buy}>Buy · {item.price}</button>
        : item.id === 'colour'
          ? <span className="sh-swatches">{ACCENTS.map(accent => <button key={accent} type="button" className={`sh-swatch ${accent}`} aria-label={accent} aria-pressed={shop.accent === accent} onClick={() => choose(accent)} />)}</span>
          : <a className="sh-play" href={HOME} onClick={forgetEntrance}>Play</a>}
    </li>
  )
}

export default function Shop({ music }: { music: boolean }) {
  const shop = useShop()
  const [note, setNote] = useState('')

  // from now on the avatar follows this visitor onto the home page
  useEffect(() => update(current => (current.visited ? current : { ...current, visited: true })), [])
  useEffect(() => {
    if (!note) return
    const timer = setTimeout(() => setNote(''), NOTE_FOR)
    return () => clearTimeout(timer)
  }, [note])

  const turns = PITY - shop.pity, day = today()
  const tasks = TASKS.filter(task => music || task.id !== MUSIC_TASK)
  return (
    <>
      <header className="bar">
        <a className="mark" href={HOME} aria-label="Riyan Maknojia, back to the home page">
          <span className="full">Riyan Maknojia</span>
          <span className="short" aria-hidden="true">RM</span>
        </a>
        <div className="sh-wallet">
          <span className="sh-who"><Pet id={shop.avatar} /></span>
          <span className="sh-pity">{locked(shop).length ? `A rare prize within ${turns} ${turns === 1 ? 'turn' : 'turns'}` : 'Every prize is yours'}</span>
          <span className="sh-purse"><span className="sh-coin" /><span><output>{shop.coins}</output> coins</span></span>
        </div>
      </header>

      <main className="sh">
        <h1>Shop</h1>
        <p>Nothing here is for sale. Explore the site to earn coins, then spend them on an avatar, on a change to the site, or on a turn of the machine. It is all kept in this browser.</p>

        <section aria-labelledby="sh-avatars">
          <h2 id="sh-avatars">Avatars <small>{shop.avatars.length} of {AVATARS.length}</small></h2>
          <p>The one you wear follows you around the site and trots along as you scroll.</p>
          <Case shop={shop} say={setNote} />
        </section>

        <div className="sh-floor">
          <Machine shop={shop} />
          <section aria-labelledby="sh-unlocks">
            <h2 id="sh-unlocks">Unlocks</h2>
            <p>Changes to the site itself, for you only. Buy one outright, or hope the machine drops it.</p>
            <ul className="sh-rows">{UNLOCKS.map(item => <Unlock key={item.id} item={item} shop={shop} say={setNote} />)}</ul>
          </section>
        </div>

        <section aria-labelledby="sh-shelf">
          <h2 id="sh-shelf">The shelf <small>{PICKS.filter(pick => shop.shelf[pick.id]).length} of {PICKS.length}</small></h2>
          <p>Every pick the machine has dropped for you.</p>
          <ul className="sh-shelf">
            {PICKS.map(pick => {
              const n = shop.shelf[pick.id] ?? 0
              return n
                ? <li key={pick.id} className="found"><span className="top"><span>{n > 1 ? `${pick.kind} × ${n}` : pick.kind}</span><span className="sh-glyph">{pick.glyph}</span></span><b>{pick.name}</b><i>Placeholder</i></li>
                : <li key={pick.id}><span className="top"><span>{pick.kind}</span><span className="sh-glyph">?</span></span><span>Not pulled yet</span></li>
            })}
          </ul>
        </section>

        <section aria-labelledby="sh-earn">
          <h2 id="sh-earn">Earning coins</h2>
          <p>These happen on the <a href={HOME}>home page</a>. Each pays once a day.</p>
          <ul className="sh-rows">
            {tasks.map(task => (
              <li key={task.id} data-needs={task.id}>
                <b>{task.name}</b>
                <span>{task.what}</span>
                <em>{shop.earned[task.id] === day ? 'Done today' : `+ ${task.coins}`}</em>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <Companion />
      {/* always on the page, so a screen reader is already listening when a note arrives; shop.css hides it while empty */}
      <p className="sh-note" role="status">{note}</p>
    </>
  )
}
