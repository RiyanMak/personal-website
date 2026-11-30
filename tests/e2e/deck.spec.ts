import { type Page } from '@playwright/test'
import { CARDS } from '../../lib/schematic/content'
import { expect, test, patchColours, stageReady, watchErrors } from './helpers'

async function atDeck(page: Page, p: number) {
  await page.evaluate(progress => scrollTo(0, window.__sch!.deckY(progress)), p)
  await page.waitForTimeout(700)
}

const boxes = (page: Page) => page.locator('.pcard').evaluateAll(cards => cards.map(card => {
  const r = card.getBoundingClientRect()
  return { x: r.x + r.width / 2, y: r.y + r.height / 2, top: r.top }
}))

test('the cards start below the screen and end face up in one row', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/')
  await stageReady(page)
  await atDeck(page, 0)
  for (const box of await boxes(page)) expect(box.top).toBeGreaterThanOrEqual(900)

  await atDeck(page, 1)
  const cards = await page.evaluate(() => window.__sch!.cards())
  expect(cards).toHaveLength(4)
  expect(cards.every(card => card.flipped)).toBe(true)
  const row = await boxes(page)
  for (let i = 1; i < 4; i++) {
    expect(Math.abs(row[i].y - row[0].y)).toBeLessThan(14) // they float a little
    expect(row[i].x).toBeGreaterThan(row[i - 1].x + 100)
  }

  await atDeck(page, 0) // scrolling back plays it backwards
  for (const box of await boxes(page)) expect(box.top).toBeGreaterThanOrEqual(900)
  expect(errors).toEqual([])
})

test('on a phone the cards end in two rows of two', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await stageReady(page)
  await atDeck(page, 1)
  const [a, b, c, d] = await boxes(page)
  expect(Math.abs(a.y - b.y)).toBeLessThan(14)
  expect(Math.abs(c.y - d.y)).toBeLessThan(14)
  expect(c.y).toBeGreaterThan(a.y + 100)
  expect(Math.abs(a.x - c.x)).toBeLessThan(5)
})

test('the page is one flat colour: the same at the top, behind the cards and further down', async ({ page }) => {
  await page.goto('/')
  await stageReady(page)
  const flat = await page.evaluate(() => {
    const n = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--bg').trim().slice(1), 16)
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  })
  expect(flat).not.toEqual([0, 0, 0])
  const places = [
    () => page.evaluate(() => scrollTo(0, 0)),
    () => atDeck(page, 0.5),
    () => page.evaluate(() => scrollTo(0, window.__sch!.stopY('ares', 0.5))),
    () => page.evaluate(() => scrollTo(0, window.__sch!.stopY('leading', 0.5))),
  ]
  for (const [place, go] of places.entries()) {
    await go()
    await page.waitForTimeout(400)
    const [common] = await patchColours(page, { x: 2, y: 430, width: 40, height: 40 })
    common.forEach((channel, i) => expect(Math.abs(channel - flat[i]), `place ${place}, channel ${i}: ${common} vs ${flat}`).toBeLessThanOrEqual(2))
  }
})

test('the two-line heading rides up and out while the first card rises, instead of zooming away', async ({ page }) => {
  await page.goto('/')
  await stageReady(page)
  await expect(page.locator('#skills-h .l1')).toHaveText('What I’m')
  await expect(page.locator('#skills-h .l2')).toHaveText('good at')
  const title = () => page.locator('#skills-h').evaluate(el => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, width: r.width } })
  await atDeck(page, 0)
  const start = await title()
  expect(start.top).toBeGreaterThan(50)
  expect(start.bottom).toBeLessThan(900)
  await atDeck(page, 0.16)
  const mid = await title()
  expect(mid.top).toBeLessThan(start.top - 100)
  expect(Math.abs(mid.width - start.width)).toBeLessThan(2)
  expect((await boxes(page))[0].top).toBeLessThan(900) // the card is already coming up under it
  await atDeck(page, 0.42)
  expect((await title()).bottom).toBeLessThan(0)
})

/** How far each card is turned about its upright axis: 0 is square on. */
const turned = (page: Page) => page.locator('.pcard').evaluateAll(cards => cards.map(card => Math.abs(new DOMMatrix(getComputedStyle(card).transform).m13)))

test('the cards turn in three dimensions: each at its own angle as they fan, square once face up', async ({ page }) => {
  await page.goto('/')
  await stageReady(page)
  await atDeck(page, 0.4)
  const fanned = await turned(page)
  expect(Math.max(...fanned)).toBeGreaterThan(0.12)
  expect(new Set(fanned.map(v => v.toFixed(2))).size).toBeGreaterThan(1)
  await atDeck(page, 1)
  expect(Math.max(...await turned(page))).toBeLessThan(0.01)
})

test('face up, the row keeps floating by itself', async ({ page }) => {
  await page.goto('/')
  await stageReady(page)
  await atDeck(page, 1)
  const tops = () => page.locator('.inner').evaluateAll(all => all.map(el => el.getBoundingClientRect().top))
  const before = await tops()
  await page.waitForTimeout(1100)
  const after = await tops()
  expect(Math.max(...before.map((top, i) => Math.abs(top - after[i])))).toBeGreaterThan(1)
})

test('each face repeats its name upside down at the foot, like a playing card', async ({ page }) => {
  await page.goto('/')
  const feet = page.locator('.face footer')
  await expect(feet).toHaveCount(CARDS.length)
  for (const [i, card] of CARDS.entries()) {
    await expect(feet.nth(i)).toHaveText(card.title)
    await expect(feet.nth(i)).toHaveAttribute('aria-hidden', 'true')
  }
  expect(await feet.first().evaluate(el => getComputedStyle(el).rotate)).toBe('180deg')
})

test('every face fits inside its card, on a wide screen, a laptop and small phones', async ({ page }) => {
  for (const size of [{ width: 1440, height: 900 }, { width: 1280, height: 680 }, { width: 390, height: 844 }, { width: 360, height: 640 }]) {
    await page.setViewportSize(size)
    await page.goto('/')
    await stageReady(page)
    const over = await page.locator('.face').evaluateAll(faces => faces.map(face => face.scrollHeight - face.clientHeight))
    expect(Math.max(...over), `${size.width}x${size.height}`).toBeLessThanOrEqual(1)
  }
})

test('the cards end up whole and on screen on tablets, short phones and phones held sideways', async ({ page }) => {
  const sizes = [[768, 1024], [820, 1180], [375, 548], [667, 375], [844, 390], [700, 600], [900, 700]]
  const faults: string[] = []
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await stageReady(page)
    await atDeck(page, 1)
    const faces = await page.locator('.face').evaluateAll(all => all.map(face => {
      const box = face.getBoundingClientRect()
      return { top: box.top, bottom: box.bottom, left: box.left, right: box.right, over: face.scrollHeight - face.clientHeight }
    }))
    expect(faces).toHaveLength(CARDS.length)
    // the row floats a few pixels, and the top bar with its soft fade covers about the first 58
    faces.forEach((f, i) => {
      const off = f.top < 58 || f.bottom > height + 8 || f.left < -6 || f.right > width + 6
      if (off || f.over > 1) faults.push(`${width}x${height} card ${i}: top ${f.top.toFixed(0)}, bottom ${f.bottom.toFixed(0)}, text over by ${f.over}`)
    })
  }
  expect(faults).toEqual([])
})
