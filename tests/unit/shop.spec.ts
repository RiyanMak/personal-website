import { expect, test } from '@playwright/test'
import { SIZE, build, framesOf } from '../../lib/shop/avatars'
import { AVATARS, DUPE_BACK, PICKS, PITY, PULL_COST, START_COINS, TASKS, UNLOCKS } from '../../lib/shop/catalog'
import { DWELL, explore } from '../../lib/shop/explore'
import { STOPS } from '../../lib/schematic/content'
import { voxels } from '../../lib/shop/figure3d'
import { PLACES, eyesLine, lineFor, songLine } from '../../lib/shop/lines'
import { CALM, FAST, SETTLE, act, fading, liftOver, pace, placeAt, settle, type Mood } from '../../lib/shop/mood'
import { buyAvatar, buyUnlock, earn, fresh, locked, parse, pickAccent, pull, wear } from '../../lib/shop/state'

/** A stand-in for Math.random that hands out these numbers in turn. */
const rolls = (...values: number[]) => { let i = 0; return () => values[i++ % values.length] }
const rich = { ...fresh(), coins: 100 }

test('a turn with no luck drops a pick, costs its price and moves one turn closer to a sure rare prize', () => {
  const turn = pull(fresh(), rolls(0.99, 0))!
  expect(turn.prize).toEqual({ kind: 'pick', pick: PICKS[0], dupe: false })
  expect(turn.state.coins).toBe(START_COINS - PULL_COST)
  expect(turn.state.shelf).toEqual({ [PICKS[0].id]: 1 })
  expect(turn.state.pity).toBe(1)
})

test('a pick that is already on the shelf hands some coins back', () => {
  const first = pull(rich, rolls(0.99, 0))!.state
  const again = pull(first, rolls(0.99, 0))!
  expect(again.prize).toMatchObject({ kind: 'pick', dupe: true })
  expect(again.state.coins).toBe(first.coins - PULL_COST + DUPE_BACK)
  expect(again.state.shelf[PICKS[0].id]).toBe(2)
})

test('after enough turns without one, the next prize is rare, and it is then owned', () => {
  const due = { ...rich, pity: PITY - 1 }
  const unlock = pull(due, rolls(0))!
  expect(unlock.prize).toEqual({ kind: 'unlock', item: UNLOCKS[0] })
  expect(unlock.state.owned).toEqual([UNLOCKS[0].id])
  expect(unlock.state.pity).toBe(0)
  const avatar = pull(due, rolls(0.999))!
  const last = AVATARS[AVATARS.length - 1]
  expect(avatar.prize).toEqual({ kind: 'avatar', item: last })
  expect(avatar.state.avatars).toContain(last.id)
  expect(avatar.state.avatar).toBe(last.id) // a won avatar is put straight on
})

test('a lucky roll drops a rare prize before it is due', () => {
  expect(pull(rich, rolls(0.01, 0))!.prize.kind).toBe('unlock')
})

test('with everything owned the machine only drops picks, and a turn nobody can pay for does nothing', () => {
  const all = { ...rich, owned: UNLOCKS.map(u => u.id), avatars: AVATARS.map(a => a.id), pity: PITY - 1 }
  expect(locked(all)).toEqual([])
  const turn = pull(all, rolls(0))!
  expect(turn.prize.kind).toBe('pick')
  expect(turn.state.pity).toBe(0)
  expect(pull({ ...fresh(), coins: PULL_COST - 1 }, rolls(0))).toBeNull()
})

test('a task pays once a day, and again the next day', () => {
  const task = TASKS[0]
  const paid = earn(fresh(), task.id, '2026-12-01')
  expect(paid.coins).toBe(START_COINS + task.coins)
  expect(earn(paid, task.id, '2026-12-01')).toBe(paid)
  expect(earn(paid, task.id, '2026-12-02').coins).toBe(START_COINS + 2 * task.coins)
  expect(earn(paid, 'no-such-task', '2026-12-01')).toBe(paid)
})

test('buying takes the price and nothing is sold twice or on credit', () => {
  const matcha = AVATARS[1]
  const bought = buyAvatar(fresh(), matcha.id)
  expect(bought).toMatchObject({ coins: START_COINS - matcha.price, avatar: matcha.id })
  expect(buyAvatar(bought, matcha.id)).toBe(bought)
  const poor = { ...fresh(), coins: 0 }
  expect(buyAvatar(poor, matcha.id)).toBe(poor)
  expect(buyUnlock(poor, UNLOCKS[0].id)).toBe(poor)
  expect(wear(bought, AVATARS[0].id).avatar).toBe(AVATARS[0].id)
  expect(wear(bought, 'prism')).toBe(bought) // not owned
})

test('the colour can only be picked once its unlock is owned', () => {
  expect(pickAccent(fresh(), 'red').accent).toBeNull()
  expect(pickAccent(buyUnlock(fresh(), 'colour'), 'red').accent).toBe('red')
})

test('a saved shop that is damaged or tampered with is read safely', () => {
  expect(parse(null)).toEqual(fresh())
  expect(parse('{not json')).toEqual(fresh())
  expect(parse('[1,2]')).toEqual(fresh())
  const odd = parse(JSON.stringify({ coins: -5.5, pity: 99, owned: ['colour', 'everything'], accent: 'green', shelf: { anime1: 2, hack: 9 }, earned: { ares: '2026-12-01', eyes: 7 }, avatars: ['prism', 'dragon'], avatar: 'dragon', visited: 'yes' }))
  expect(odd).toEqual({ coins: 0, pity: PITY - 1, owned: ['colour'], accent: null, shelf: { anime1: 2 }, earned: { ares: '2026-12-01' }, avatars: ['byte', 'prism'], avatar: 'byte', visited: false })
  const kept = { ...fresh(), coins: 9, accent: 'blue' as const, owned: ['colour'], visited: true }
  expect(parse(JSON.stringify(kept))).toEqual(kept)
})

test('a stop counts once the reader has spent a moment in it and reached its end', () => {
  const H = 900
  expect(explore(0, -3000, 800, H, 0.5)).toEqual({ dwell: 0.5, done: false }) // at the end, but only just arrived
  expect(explore(DWELL, 200, 4000, H, 0.5)).toEqual({ dwell: DWELL + 0.5, done: false }) // long enough, not at the end
  expect(explore(DWELL, -3000, 880, H, 0.5).done).toBe(true)
  expect(explore(DWELL, -4000, -100, H, 0.5)).toEqual({ dwell: DWELL, done: true }) // already scrolled past it
  expect(explore(0, -4000, -100, H, 0.5)).toEqual({ dwell: 0, done: false }) // a link that glided over it
})

test('every avatar is drawn on an even grid that fits, with a paint for each letter', () => {
  for (const { id } of AVATARS) {
    const { frames, paints } = framesOf(id)
    expect(frames.length, id).toBeGreaterThan(0)
    for (const rows of frames) {
      expect(rows.length, id).toBeLessThanOrEqual(SIZE - 2)
      for (const row of rows) {
        expect(row.length, id).toBe(rows[0].length)
        for (const ch of row) if (ch !== '.') expect(paints, `${id}: ${ch}`).toContain(ch)
      }
    }
  }
})

test('each avatar builds a body in real colours at any moment, the accent included', () => {
  for (const { id } of AVATARS)
    for (const time of [0, 1.3, 2.4, 3.3, 4.1]) {
      const { cells, loose, w } = build(id, time, '#123456')
      expect(cells.size, id).toBeGreaterThan(20)
      expect(w, id).toBeGreaterThan(8)
      for (const block of [...cells.values(), ...loose]) {
        expect(block.colour, id).toMatch(/^(#[0-9a-f]{6}|hsl\()/)
        expect(block.alpha, id).toBeGreaterThanOrEqual(0)
        expect(block.alpha, id).toBeLessThanOrEqual(1)
      }
    }
  expect([...build('byte', 0, '#123456').cells.values()].some(cell => cell.colour === '#123456')).toBe(true)
})

test('Blindfold lifts its band and Static glitches when told to, whatever their own clocks say', () => {
  const eyes = (lit?: boolean, time = 0) => [...build('blindfold', time, '#123456', lit).cells.values()].some(cell => ['#edfeff', '#7ff3f8'].includes(cell.colour))
  expect(eyes(undefined, 0)).toBe(true) // left alone, its band is up at this moment
  expect(eyes(false, 0)).toBe(false)
  expect(eyes(undefined, 1)).toBe(false) // and down at this one
  expect(eyes(true, 1)).toBe(true)
  // Static's ghost images are the only loose blocks it has
  expect(build('static', 0, '#123456').loose).toHaveLength(0)
  expect(build('static', 0, '#123456', true).loose.length).toBeGreaterThan(0)
})

test('each avatar answers to its own signal from the page', () => {
  const at = (id: string, mood: Partial<Mood> = {}) => act(id, { ...CALM, ...mood })
  expect(at('byte', { unpaid: true }).rate).toBeGreaterThan(at('byte').rate)
  expect(at('matcha', { stop: 'offduty' }).rate).toBeGreaterThan(at('matcha', { stop: 'ares' }).rate)
  expect(at('ember', { stop: 'ares' }).rate).toBeGreaterThan(at('ember', { stop: 'offduty' }).rate)
  expect(at('onigiri', { speed: 1 }).rate).toBeGreaterThan(at('onigiri').rate)
  expect(at('prism', { paid: true }).rate).toBeGreaterThan(at('prism').rate)
  expect(at('boombox', { playing: true }).rate).toBe(1)
  expect(at('boombox', { playing: false }).rate).toBe(0)
  expect(at('boombox').rate).toBe(1) // a page with no music: it plays on
  expect(at('cosmo', { speed: 1, dir: 1 }).rate).toBeGreaterThan(1)
  expect(at('cosmo', { speed: 1, dir: -1 }).rate).toBeLessThan(0) // scrolling up turns its sky back
  expect(at('static').lit).toBeUndefined() // left to glitch on its own
  expect(at('static', { speed: 1 }).lit).toBe(true)
  expect(at('blindfold').lit).toBe(false)
  expect(at('blindfold', { eyes: true }).lit).toBe(true)
  expect(at('no-such-avatar')).toEqual({ rate: 1 })
  const stirred: Mood = { stop: 'offduty', eyes: true, playing: false, speed: 1, dir: -1, unpaid: true, paid: true }
  for (const { id } of AVATARS) {
    expect(Number.isFinite(at(id).rate), id).toBe(true)
    // Ember's stop is Ares; every other signal is already on
    expect([stirred, { ...stirred, stop: 'ares' }].some(mood => act(id, mood).rate !== at(id).rate || act(id, mood).lit !== at(id).lit), `${id} has a trait`).toBe(true)
  }
})

test('scroll speed tops out at 1 and fades once the page stops', () => {
  expect(pace(0, 16)).toBe(0)
  expect(pace(-FAST, 1000)).toBe(1)
  expect(pace(FAST * 9, 1000)).toBe(1)
  expect(pace(FAST / 2, 1000)).toBeCloseTo(0.5)
  expect(fading(0.8, 0)).toBe(0.8)
  expect(fading(0.8, 150)).toBeLessThan(0.8)
  expect(fading(0.8, 60_000)).toBe(0)
})

test('the reader is on the place at the middle of the screen, and has settled once they stay', () => {
  const boxes = [{ id: 'ares', top: -900, bottom: 300 }, { id: 'bsg', top: 300, bottom: 1500 }]
  expect(placeAt(boxes, 800)).toBe('bsg')
  expect(placeAt(boxes, 400)).toBe('ares')
  expect(placeAt(boxes, 4000)).toBe('')
  let seen = settle({ id: '', secs: 0 }, 'ares', 0.25)
  expect(seen).toEqual({ id: 'ares', secs: 0 })
  seen = settle(settle(seen, 'ares', 0.25), 'ares', 0.25)
  expect(seen.secs).toBeGreaterThanOrEqual(SETTLE)
  expect(settle(seen, 'bsg', 0.25)).toEqual({ id: 'bsg', secs: 0 }) // moving on starts the count again
})

test('the speech bubble rises over a caption in the avatar’s corner, and only then', () => {
  // as measured on the site at 1728 × 936: the avatar, and a stop's step caption just above and left of it
  const pal = { left: 1634, top: 842, right: 1712, bottom: 920 }
  const caption = { left: 1289, top: 727, right: 1680, bottom: 841 }
  expect(liftOver(pal, caption, 936)).toBe(842 - 727)
  expect(liftOver(pal, null, 936)).toBe(0)
  expect(liftOver(pal, { ...caption, left: 100, right: 500 }, 936)).toBe(0) // across the screen from it
  expect(liftOver(pal, { ...caption, top: 300, bottom: 420 }, 936)).toBe(0) // well above it
  expect(liftOver(pal, { ...caption, top: -2000 }, 936)).toBe(0) // the text version's long list: nothing to rise over
})

test('the avatar has a line for every place, and an avatar’s own line wins', () => {
  for (const place of PLACES) expect(lineFor('byte', place), place).toBeTruthy()
  expect(STOPS.every(stop => PLACES.includes(stop.id))).toBe(true)
  expect(lineFor('ember', 'ares')).not.toBe(lineFor('byte', 'ares'))
  expect(lineFor('ember', 'bsg')).toBe(lineFor('byte', 'bsg'))
  expect(lineFor('byte', '')).toBeUndefined()
  expect(lineFor('byte', 'music')).toBeUndefined()
  const song = { name: 'Nights', artist: 'Frank Ocean', playing: true }
  expect(songLine('byte', song)).toContain('Nights, Frank Ocean')
  expect(songLine('boombox', song)).not.toBe(songLine('byte', song))
  expect(songLine('byte', { ...song, playing: false })).not.toContain('Nights')
  expect(eyesLine('blindfold')).not.toBe(eyesLine('byte'))
})

test('the 3D figure stands every avatar on the floor, with its eyes as thin blocks in front of its face', () => {
  for (const { id } of AVATARS) {
    const model = build(id, 1.2, '#a24dff'), blocks = voxels(model), eyes = [...model.cells.values()].filter(cell => cell.eye).length
    expect(blocks, id).toHaveLength(model.cells.size + eyes)
    for (const block of blocks) {
      expect(block.y, id).toBeGreaterThan(0)
      expect(Math.abs(block.x), id).toBeLessThan(SIZE / 2)
    }
    const front = blocks.filter(block => block.z > 0)
    expect(front, id).toHaveLength(eyes)
    for (const eye of front) expect(eye.z - eye.deep / 2, id).toBeCloseTo(2) // it starts where the body, 4 cells deep, ends
  }
})
