// What the shop holds. Prices, odds and what pays coins are Claude's guesses, there for Riyan to tune.
import { STOPS } from '../schematic/content'

/** Where the visitor's shop is kept in localStorage. The boot script in app/layout.tsx reads it for the colour. */
export const SHOP_KEY = 'shop-v1'
export const START_COINS = 6
export const PULL_COST = 2
/** Coins handed back when the machine drops a pick that is already on the shelf. */
export const DUPE_BACK = 1
export const RARE_CHANCE = 1 / 6
/** This many turns in a row without a rare prize, and the next one is rare. */
export const PITY = 5

export const ACCENTS = ['purple', 'red', 'blue'] as const
export type Accent = (typeof ACCENTS)[number]

export interface Item { id: string; price: number; name: string; what: string }

export const STARTER = 'byte'
/** The avatars. Their drawings are in avatars.ts, kept apart so the home page can count coins without loading them. */
export const AVATARS: Item[] = [
  { id: STARTER, price: 0, name: 'Byte', what: 'The starter. Its antenna keeps a pulse.' },
  { id: 'matcha', price: 3, name: 'Matcha', what: 'A warm cup. Steam curls off the top.' },
  { id: 'onigiri', price: 3, name: 'Onigiri', what: 'Hops on the spot and kicks up rice.' },
  { id: 'boombox', price: 4, name: 'Boombox', what: 'Keeps the beat. Bars and notes rise off it.' },
  { id: 'ember', price: 5, name: 'Ember', what: 'A small flame that never sits still.' },
  { id: 'static', price: 5, name: 'Static', what: 'An old set that glitches every few seconds.' },
  { id: 'blindfold', price: 6, name: 'Blindfold', what: 'Lifts the band now and then. Do not stare.' },
  { id: 'cosmo', price: 7, name: 'Cosmo', what: 'Made of night sky, with a moon in tow.' },
  { id: 'prism', price: 8, name: 'Prism', what: 'Cut glass. Every colour runs across it.' },
]

/** Changes to the site itself, for this visitor only. */
export const UNLOCKS: Item[] = [
  { id: 'colour', price: 4, name: 'Pick the colour', what: 'Red, blue or purple, your choice. Everyone else gets one at random.' },
  { id: 'entrance', price: 3, name: 'Replay the entrance', what: 'Plays the throne scene again without opening a new tab.' },
]

export interface Pick { id: string; kind: string; glyph: string; name: string }
// TODO(content): Riyan's real picks. Until they arrive, every capsule says it is a placeholder.
export const PICKS: Pick[] = [
  { id: 'anime1', kind: 'Anime', glyph: 'A', name: 'Favourite anime' },
  { id: 'anime2', kind: 'Anime', glyph: 'A', name: 'Anime to start with' },
  { id: 'food1', kind: 'Food', glyph: 'F', name: 'Best meal in Dallas' },
  { id: 'food2', kind: 'Food', glyph: 'F', name: 'Late night spot' },
  { id: 'matcha', kind: 'Matcha', glyph: 'M', name: 'Matcha order' },
  { id: 'song1', kind: 'Music', glyph: 'S', name: 'Song on repeat' },
  { id: 'song2', kind: 'Music', glyph: 'S', name: 'Indian track to start with' },
  { id: 'game', kind: 'Games', glyph: 'G', name: 'Game I keep going back to' },
]

export interface Task { id: string; coins: number; name: string; what: string }
/** Needs the music badge, which the site only has when Last.fm is set up. */
export const MUSIC_TASK = 'repeat'
/** What pays coins, once a day each. The home page reports them (app/components/shop/Earner.tsx). */
export const TASKS: Task[] = [
  ...STOPS.map(stop => ({ id: stop.id, coins: 2, name: stop.name, what: 'Scroll through it to its end.' })),
  // the eyes also open by themselves when Awards is left alone, which is the only way they open on a phone, so that counts
  { id: 'eyes', coins: 3, name: 'Open both eyes', what: 'Stay on Awards until both eyes have opened.' },
  { id: 'entrance', coins: 3, name: 'Sit through the entrance', what: 'Watch it break without skipping.' },
  { id: MUSIC_TASK, coins: 3, name: 'Check what is on repeat', what: 'Open the music badge in the top bar.' },
]
