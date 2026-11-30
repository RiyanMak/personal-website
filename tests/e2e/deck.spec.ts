import { type Page } from '@playwright/test'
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
    expect(Math.abs(row[i].y - row[0].y)).toBeLessThan(5)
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
  expect(Math.abs(a.y - b.y)).toBeLessThan(5)
  expect(Math.abs(c.y - d.y)).toBeLessThan(5)
  expect(c.y).toBeGreaterThan(a.y + 100)
  expect(Math.abs(a.x - c.x)).toBeLessThan(5)
})

test('the deep colour behind the cards is the accent’s own, unconverted', async ({ page }) => {
  await page.goto('/')
  await stageReady(page)
  await atDeck(page, 0.5)
  const [common] = await patchColours(page, { x: 2, y: 430, width: 40, height: 40 })
  const deep = await page.evaluate(() => {
    const n = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--deep').trim().slice(1), 16)
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  })
  common.forEach((channel, i) => expect(Math.abs(channel - deep[i]), `channel ${i}: ${common} vs ${deep}`).toBeLessThanOrEqual(2))
})
