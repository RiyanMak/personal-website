// The visitor's shop as plain data, and the moves on it. Nothing here touches the browser, so the unit tests can run it.
import { ACCENTS, AVATARS, DUPE_BACK, PICKS, PITY, PULL_COST, RARE_CHANCE, STARTER, START_COINS, TASKS, UNLOCKS, type Accent, type Item, type Pick } from './catalog'

export interface ShopState {
  coins: number
  /** Turns of the machine since the last rare prize. */
  pity: number
  /** The unlocks bought or won, by id. */
  owned: string[]
  /** The colour chosen with the colour unlock, or null for a random one on each load. */
  accent: Accent | null
  /** Pick id → how many times the machine has dropped it. */
  shelf: Record<string, number>
  /** Task id → the day it last paid, as YYYY-MM-DD. */
  earned: Record<string, string>
  avatars: string[]
  avatar: string
  /** True once the shop has been opened. Only then does the avatar follow the visitor onto the home page. */
  visited: boolean
}

export const fresh = (): ShopState => ({
  coins: START_COINS, pity: 0, owned: [], accent: null, shelf: {}, earned: {}, avatars: [STARTER], avatar: STARTER, visited: false,
})

const known = (value: unknown, items: readonly { id: string }[]) => (Array.isArray(value) ? items.map(item => item.id).filter(id => value.includes(id)) : [])
const count = (value: unknown, fallback: number) => (typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : fallback)
const record = (value: unknown): Record<string, unknown> => (typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {})

/** Reads a saved shop. It comes from localStorage, which anything could have written, so every field is checked. */
export function parse(raw: string | null): ShopState {
  const base = fresh()
  let saved: unknown
  try { saved = JSON.parse(raw ?? 'null') } catch { return base }
  if (typeof saved !== 'object' || saved === null) return base
  const s = record(saved), shelf = record(s.shelf), earned = record(s.earned)
  const avatars = [...new Set([STARTER, ...known(s.avatars, AVATARS)])]
  return {
    coins: count(s.coins, base.coins),
    pity: Math.min(PITY - 1, count(s.pity, 0)),
    owned: known(s.owned, UNLOCKS),
    accent: ACCENTS.find(accent => accent === s.accent) ?? null,
    shelf: Object.fromEntries(PICKS.map(pick => [pick.id, count(shelf[pick.id], 0)] as const).filter(([, n]) => n > 0)),
    earned: Object.fromEntries(TASKS.flatMap(task => { const day = earned[task.id]; return typeof day === 'string' ? [[task.id, day] as const] : [] })),
    avatars,
    avatar: avatars.find(id => id === s.avatar) ?? STARTER,
    visited: s.visited === true,
  }
}

/** Pays a task's coins, once a day. `today` is YYYY-MM-DD. */
export function earn(state: ShopState, task: string, today: string): ShopState {
  const paid = TASKS.find(t => t.id === task)
  if (!paid || state.earned[task] === today) return state
  return { ...state, coins: state.coins + paid.coins, earned: { ...state.earned, [task]: today } }
}

/** Buys an avatar and puts it on. Nothing changes if it is owned already or costs too much. */
export function buyAvatar(state: ShopState, id: string): ShopState {
  const item = AVATARS.find(a => a.id === id)
  if (!item || state.avatars.includes(id) || state.coins < item.price) return state
  return { ...state, coins: state.coins - item.price, avatars: [...state.avatars, id], avatar: id }
}

export const wear = (state: ShopState, id: string): ShopState => (state.avatars.includes(id) && state.avatar !== id ? { ...state, avatar: id } : state)

export function buyUnlock(state: ShopState, id: string): ShopState {
  const item = UNLOCKS.find(u => u.id === id)
  if (!item || state.owned.includes(id) || state.coins < item.price) return state
  return { ...state, coins: state.coins - item.price, owned: [...state.owned, id] }
}

export const pickAccent = (state: ShopState, accent: Accent): ShopState => (state.owned.includes('colour') && state.accent !== accent ? { ...state, accent } : state)

export type Prize = { kind: 'pick'; pick: Pick; dupe: boolean } | { kind: 'unlock'; item: Item } | { kind: 'avatar'; item: Item }

/** Everything the machine can still drop as a rare prize. */
export const locked = (state: ShopState) => [
  ...UNLOCKS.filter(u => !state.owned.includes(u.id)).map(item => ({ kind: 'unlock' as const, item })),
  ...AVATARS.filter(a => !state.avatars.includes(a.id)).map(item => ({ kind: 'avatar' as const, item })),
]

/**
 * One turn of the machine. `roll` gives numbers from 0 up to (not including) 1, as Math.random does.
 * Returns null when the turn cannot be paid for.
 */
export function pull(state: ShopState, roll: () => number): { state: ShopState; prize: Prize } | null {
  if (state.coins < PULL_COST) return null
  const rares = locked(state), paid = { ...state, coins: state.coins - PULL_COST }
  const one = <T>(list: T[]) => list[Math.min(list.length - 1, Math.floor(roll() * list.length))]
  if (rares.length > 0 && (state.pity >= PITY - 1 || roll() < RARE_CHANCE)) {
    const prize = one(rares)
    return prize.kind === 'avatar'
      ? { prize, state: { ...paid, pity: 0, avatars: [...paid.avatars, prize.item.id], avatar: prize.item.id } }
      : { prize, state: { ...paid, pity: 0, owned: [...paid.owned, prize.item.id] } }
  }
  const pick = one(PICKS), had = paid.shelf[pick.id] ?? 0
  return {
    prize: { kind: 'pick', pick, dupe: had > 0 },
    state: { ...paid, coins: paid.coins + (had > 0 ? DUPE_BACK : 0), pity: rares.length > 0 ? paid.pity + 1 : 0, shelf: { ...paid.shelf, [pick.id]: had + 1 } },
  }
}
