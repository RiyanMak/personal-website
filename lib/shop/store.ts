// The one copy of the visitor's shop in this tab. It is saved in localStorage, and the shop page and the home page share it.
import { useSyncExternalStore } from 'react'
import { SHOP_KEY } from './catalog'
import { earn, fresh, parse, type ShopState } from './state'

const SERVER = fresh() // what the server renders, and what the page shows until it has read the saved shop
const listeners = new Set<() => void>()
let state: ShopState | null = null

// Storage can be blocked (private modes, embedded frames): the shop still works, it just forgets.
const read = () => { try { return parse(localStorage.getItem(SHOP_KEY)) } catch { return fresh() } }
const tellAll = () => listeners.forEach(tell => tell())
// another tab spent or earned: take its word for it
const otherTab = (event: StorageEvent) => { if (event.key === SHOP_KEY) { state = read(); tellAll() } }

export const getShop = (): ShopState => (state ??= read())

/** Applies a move from state.ts and saves the result. A move that returns the same state changes nothing. */
export function update(move: (state: ShopState) => ShopState) {
  const next = move(getShop())
  if (next === state) return
  state = next
  try { localStorage.setItem(SHOP_KEY, JSON.stringify(next)) } catch { /* as above: carry on unsaved */ }
  tellAll()
}

function subscribe(tell: () => void) {
  if (listeners.size === 0) addEventListener('storage', otherTab)
  listeners.add(tell)
  return () => {
    listeners.delete(tell)
    if (listeners.size === 0) removeEventListener('storage', otherTab)
  }
}

export const useShop = () => useSyncExternalStore(subscribe, getShop, () => SERVER)

/** The visitor's own day, as YYYY-MM-DD. */
export const today = () => new Date().toLocaleDateString('en-CA')

/** Pays a task from catalog.ts, if it has not paid today. */
export const award = (task: string) => update(current => earn(current, task, today()))
