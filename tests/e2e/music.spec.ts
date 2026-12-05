// The music, read from the stand-in Last.fm in tests/fixtures/lastfm.mjs.
import { STOPS } from '../../lib/schematic/content'
import { expect, stageReady, test, watchErrors } from './helpers'

test('the badge shows the song on now, and the last five on hover', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/')
  const badge = page.getByRole('button', { name: /Listening to Nights by Frank Ocean/ })
  await expect(badge).toBeVisible()
  await badge.hover()
  const recent = page.locator('#m-pop li')
  await expect(recent).toHaveCount(5)
  await expect(recent.nth(1)).toContainText('Tum Hi Ho')
  await expect(recent.nth(1)).toContainText(/\d+ min ago/) // Next keeps the answer up to a minute, so 4 can read as 5
  await page.keyboard.press('Escape')
  await expect(page.locator('#m-pop')).toBeHidden()
  expect(errors).toEqual([])
})

test('the badge leaves the bar once the first project reaches it, and comes back above it', async ({ page }) => {
  await page.goto('/')
  await stageReady(page)
  const badge = page.locator('.m-badge')
  await expect(badge).toBeVisible()
  await page.evaluate(id => scrollTo(0, window.__sch!.stopY(id, 0.02)), STOPS[0].id)
  await expect(badge).toBeHidden()
  await page.evaluate(() => scrollTo(0, 0))
  await expect(badge).toBeVisible()
})

test('"On repeat" sits after Off duty and before Contact, with the plays and the top artists', async ({ page }) => {
  await page.goto('/')
  const order = await page.locator('main > section, main > .ending > section').evaluateAll(all => all.map(s => s.id))
  expect(order.indexOf('music')).toBe(order.indexOf('contact') - 1)
  expect(order.indexOf('music')).toBeGreaterThan(order.indexOf('offduty'))
  const music = page.locator('#music')
  await expect(music.getByRole('heading', { name: 'On repeat' })).toBeAttached()
  await expect(music.locator('.m-title')).toHaveText('Nights')
  await expect(music.locator('.m-live')).toHaveText('Playing now')
  await expect(music.locator('.m-list li')).toHaveCount(5)
  await expect(music.locator('.m-top li')).toHaveCount(2)
  await expect(music.locator('.m-top li').first()).toContainText('142 plays')
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('the music is in the page as served', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('#music .m-title')).toHaveText('Nights')
    await expect(page.locator('#music .m-list')).toContainText('Arijit Singh')
  })
})
