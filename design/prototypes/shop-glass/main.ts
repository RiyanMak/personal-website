// A throwaway preview of the shop: the first preview's structure (a glass display case with real depth, the avatar worn
// beside the nine) in plain frosted glass, and under it a capsule machine that is a real 3D scene (machine.ts).
// The site's own code draws the avatars and decides every purchase and every turn of the machine.
// Build as design/prototypes/avatar-reactions/main.ts says, with this file in its place, and with the import of
// 'three' in machine.js pointed at https://cdn.jsdelivr.net/npm/three@<version>/build/three.module.js.
import { AVATARS, DUPE_BACK, PICKS, PULL_COST, TASKS, UNLOCKS } from '../../../lib/shop/catalog'
import { repaintPets, spinPet, watchPet } from '../../../lib/shop/pets'
import { buyAvatar, buyUnlock, fresh, pull, wear, type Prize, type ShopState } from '../../../lib/shop/state'
import { createMachine, type Machine } from './machine'

const TODAY = 'today' // the real shop keeps the date a task last paid; one made-up day is enough here
const GIFT = 5 // coins the preview's own button hands out
const RINGS = 12 // layers of glass from the back of a case to its front
const REST = { turn: -9, lean: 4 } // deg: how a case stands when nothing moves it

const $ = <T extends Element = HTMLElement>(selector: string) => {
  const el = document.querySelector<T>(selector)
  if (!el) throw new Error(`The preview page has no ${selector}`)
  return el
}
const esc = (text: string) => text.replace(/[&<>"]/g, ch => `&#${ch.charCodeAt(0)};`)
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// a visitor a little way in: two avatars, two tasks done today
const start = (): ShopState => ({ ...fresh(), coins: 12, avatars: ['byte', 'ember'], avatar: 'ember', earned: { [TASKS[1].id]: TODAY, [TASKS[2].id]: TODAY } })
let shop = start()
let turning = false

// ── the parts that never change, built once so the avatar canvases stay put ──
$('#avatars').innerHTML = AVATARS.map(({ id, name, what }) => `
  <li class="bay" data-id="${id}">
    <div class="cell"><canvas aria-hidden="true"></canvas><i class="puck"></i></div>
    <div class="tag"><b>${esc(name)}</b><span>${esc(what)}</span><button type="button" class="pill"></button></div>
  </li>`).join('')
// the glass of a case: layers from its back to its front, which blend into one thick wall (see .ring in the styles)
for (const box of document.querySelectorAll('.case')) {
  box.insertAdjacentHTML('beforeend', Array.from({ length: RINGS }, (_, i) => `<i class="ring${i === RINGS - 1 ? ' front' : ''}" style="--at: ${i / (RINGS - 1)}"></i>`).join(''))
}
$('#unlocks').innerHTML = UNLOCKS.map(({ id, name, what }) => `<li data-id="${id}"><b>${esc(name)}</b><span>${esc(what)}</span><button type="button" class="pill"></button></li>`).join('')
$('#shelf').innerHTML = PICKS.map(({ id, kind }) => `<li data-id="${id}"><i class="cap"></i><span>${esc(kind)}</span><b></b></li>`).join('')
$('#tasks').innerHTML = TASKS.map(({ id, name }) => `<li data-id="${id}"><b>${esc(name)}</b><span></span></li>`).join('')

const bays = [...document.querySelectorAll<HTMLElement>('#avatars .bay')]
watchPet($<HTMLCanvasElement>('#mine'), () => shop.avatar)
for (const bay of bays) watchPet(bay.querySelector('canvas') as HTMLCanvasElement, () => bay.dataset.id ?? '')

let machine: Machine | null = null
try {
  machine = createMachine($<HTMLCanvasElement>('#machine'))
} catch (error) {
  console.warn('The 3D machine could not start, so the crank works without it.', error)
  $('#machine').hidden = true
}

/** Puts what the shop now holds on the page. */
function sync() {
  const worn = AVATARS.find(avatar => avatar.id === shop.avatar) ?? AVATARS[0]
  $('#mine-name').textContent = worn.name
  $('#mine-what').textContent = worn.what
  $('#coins').textContent = plural(shop.coins, 'coin')
  $('#count').textContent = `${shop.avatars.length} of ${AVATARS.length}`
  for (const bay of bays) {
    const avatar = AVATARS.find(a => a.id === bay.dataset.id), button = bay.querySelector('button')
    if (!avatar || !button) continue
    const owned = shop.avatars.includes(avatar.id), on = shop.avatar === avatar.id
    bay.classList.toggle('on', on)
    button.textContent = on ? 'Wearing' : owned ? 'Wear' : `Buy · ${avatar.price}`
    button.classList.toggle('on', on)
    button.disabled = !owned && shop.coins < avatar.price
    button.setAttribute('aria-pressed', String(on))
    button.setAttribute('aria-label', on ? `Wearing ${avatar.name}` : owned ? `Wear ${avatar.name}` : `Buy ${avatar.name} for ${plural(avatar.price, 'coin')}`)
  }
  for (const row of document.querySelectorAll<HTMLElement>('#unlocks li')) {
    const unlock = UNLOCKS.find(u => u.id === row.dataset.id), button = row.querySelector('button')
    if (!unlock || !button) continue
    const mine = shop.owned.includes(unlock.id)
    button.textContent = mine ? 'Unlocked' : `Buy · ${unlock.price}`
    button.disabled = mine || shop.coins < unlock.price
    button.setAttribute('aria-label', mine ? `${unlock.name}, unlocked` : `Buy ${unlock.name} for ${plural(unlock.price, 'coin')}`)
  }
  for (const slot of document.querySelectorAll<HTMLElement>('#shelf li')) {
    const pick = PICKS.find(p => p.id === slot.dataset.id)
    if (!pick) continue
    const n = shop.shelf[pick.id] ?? 0
    slot.classList.toggle('found', n > 0)
    ;(slot.querySelector('i') as HTMLElement).textContent = n ? pick.glyph : '?'
    ;(slot.querySelector('b') as HTMLElement).textContent = n > 1 ? `${pick.name} × ${n}` : n ? pick.name : 'Not pulled yet'
  }
  $('#shelf-count').textContent = `${PICKS.filter(pick => shop.shelf[pick.id]).length} of ${PICKS.length}`
  for (const row of document.querySelectorAll<HTMLElement>('#tasks li')) {
    const task = TASKS.find(t => t.id === row.dataset.id)
    if (!task) continue
    const done = shop.earned[task.id] === TODAY
    row.classList.toggle('done', done)
    ;(row.querySelector('span') as HTMLElement).textContent = done ? 'Done' : `+${task.coins}`
  }
  $('#earned').textContent = `${TASKS.filter(task => shop.earned[task.id] === TODAY).length} of ${TASKS.length} today`
  $<HTMLButtonElement>('#crank').disabled = turning || shop.coins < PULL_COST
  $('#short').hidden = turning || shop.coins >= PULL_COST
}

/** The card for what the machine dropped. A new node each time, so its entrance plays again. */
function card(prize: Prize) {
  const [tone, kind, glyph, name, what, after] = prize.kind === 'pick'
    ? ['common', prize.pick.kind, prize.pick.glyph, prize.pick.name, 'Placeholder. The real pick goes here.', prize.dupe ? `You had this one. ${plural(DUPE_BACK, 'coin')} back.` : 'New on the shelf.']
    : ['rare', prize.kind === 'avatar' ? 'Rare avatar' : 'Rare unlock', '★', prize.item.name, prize.item.what, prize.kind === 'avatar' ? 'Wearing it now.' : 'Unlocked. It is in the list.']
  $('#drop').innerHTML = `<article class="card ${tone}"><header><span>${esc(kind)}</span><i>${esc(glyph)}</i></header><h3>${esc(name)}</h3><p>${esc(what)}</p><footer>${esc(after)}</footer></article>`
}

$('#avatars').addEventListener('click', event => {
  const target = event.target as Element, id = target.closest<HTMLElement>('.bay')?.dataset.id
  if (!id) return
  if (target.closest('button')) shop = shop.avatars.includes(id) ? wear(shop, id) : buyAvatar(shop, id)
  spinPet(id) // a press on the avatar itself only spins it
  sync()
})
$('#unlocks').addEventListener('click', event => {
  const id = (event.target as Element).closest('button')?.closest<HTMLElement>('li')?.dataset.id
  if (!id) return
  shop = buyUnlock(shop, id)
  sync()
})
$('#crank').addEventListener('click', async () => {
  if (turning) return
  // as in Machine.tsx: the luck is decided now, and the turn is settled when the capsule opens, on what the shop holds by then
  const rolled = [Math.random(), Math.random()]
  const replay = () => { let i = 0; return () => rolled[i++ % rolled.length] }
  const first = pull(shop, replay())
  if (!first) return
  turning = true
  sync()
  await machine?.turn(first.prize.kind !== 'pick')
  turning = false
  const result = pull(shop, replay())
  if (!result) { sync(); return }
  const { prize } = result
  shop = result.state
  if (prize.kind === 'avatar') spinPet(prize.item.id)
  card(prize)
  sync()
  if (prize.kind === 'pick') {
    const slot = document.querySelector<HTMLElement>(`#shelf li[data-id="${prize.pick.id}"]`)
    slot?.classList.remove('new')
    void slot?.offsetWidth // so the landing plays again for one it already holds
    slot?.classList.add('new')
  }
})

// ── the cases tilt towards a mouse pointer, or drift a little on their own ──
const look = { x: 0, y: 0, on: false }
addEventListener('pointermove', event => { if (event.pointerType === 'mouse') { look.x = event.clientX; look.y = event.clientY; look.on = true } }, { passive: true })
document.documentElement.addEventListener('pointerleave', () => { look.on = false })
const cases = [...document.querySelectorAll<HTMLElement>('.case')].map(node => ({ node, ...REST }))
const clamp = (v: number) => Math.max(-1, Math.min(1, v))
function tilt(ms: number) {
  const time = ms / 1000
  for (const c of cases) {
    const box = (c.node.parentElement as HTMLElement).getBoundingClientRect()
    if (box.bottom < 0 || box.top > innerHeight) continue
    const turn = look.on ? clamp((look.x - box.left - box.width / 2) / box.width) * 10 : Math.sin(time * 0.5) * 8
    const lean = look.on ? clamp((box.top + box.height / 2 - look.y) / box.height) * 5 : 3 + Math.sin(time * 0.37) * 2
    c.turn += (turn - c.turn) * 0.08
    c.lean += (lean - c.lean) * 0.08
    c.node.style.transform = `rotateX(${c.lean}deg) rotateY(${c.turn}deg)`
  }
  requestAnimationFrame(tilt)
}
if (!calm()) requestAnimationFrame(tilt)

// ── the preview's own controls ──
$('#gift').addEventListener('click', () => {
  shop = { ...shop, coins: shop.coins + GIFT }
  sync()
})
$('#reset').addEventListener('click', () => {
  shop = start()
  $('#drop').innerHTML = ''
  sync()
})
$('#swatches').addEventListener('click', event => {
  const accent = (event.target as Element).closest<HTMLElement>('[data-accent]')?.dataset.accent
  if (!accent) return
  document.documentElement.dataset.accent = accent
  for (const swatch of document.querySelectorAll<HTMLElement>('#swatches button')) swatch.setAttribute('aria-pressed', String(swatch.dataset.accent === accent))
  repaintPets() // some avatars wear the page's colour
  machine?.recolour()
})

sync()
