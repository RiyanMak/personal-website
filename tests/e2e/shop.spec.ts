// The shop (/shop), and its marks on the home page: the coin count in the bar, coins for exploring, and the avatar.
import { test as visitor, type Page } from '@playwright/test'
import { ENTRANCE_SEEN, STOPS } from '../../lib/schematic/content'
import { SHOP_KEY, START_COINS } from '../../lib/shop/catalog'
import { DWELL } from '../../lib/shop/explore'
import { expect, stageReady, test, watchErrors } from './helpers'

/** Starts the visitor off with this shop, written before any of the page's scripts run. */
const withShop = (page: Page, shop: Record<string, unknown>) =>
  page.addInitScript(([key, value]) => { if (!localStorage.getItem(key)) localStorage.setItem(key, value) }, [SHOP_KEY, JSON.stringify(shop)] as const)
const saved = (page: Page) => page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? '{}'), SHOP_KEY)

test('the shop opens with the starter avatar worn, both 3D scenes running and no errors', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/shop')
  await expect(page.getByRole('heading', { level: 1, name: 'Shop' })).toBeVisible()
  await expect(page.locator('.sh-wallet output')).toHaveText(String(START_COINS))
  await expect(page.locator('.sh-worn h2')).toHaveText('Byte')
  await expect(page.getByRole('button', { name: 'Wearing Byte' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.sh-figure.live, .sh-machine.live')).toHaveCount(2)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0)
  expect(errors).toEqual([])
})

test('an avatar can be bought and is then worn; one that costs too much cannot', async ({ page }) => {
  await page.goto('/shop')
  await expect(page.getByRole('button', { name: 'Buy Prism for 8 coins' })).toBeDisabled()
  await page.getByRole('button', { name: 'Buy Matcha for 3 coins' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Matcha is with you now.' })).toBeVisible() // first: the note only stays a few seconds
  await expect(page.locator('.sh-wallet output')).toHaveText(String(START_COINS - 3))
  await expect(page.locator('.sh-worn h2')).toHaveText('Matcha')
  await page.getByRole('button', { name: 'Wear Byte' }).click()
  await expect(page.locator('.sh-worn h2')).toHaveText('Byte')
  expect(await saved(page)).toMatchObject({ coins: START_COINS - 3, avatars: ['byte', 'matcha'], avatar: 'byte', visited: true })
})

test('a turn of the machine costs two coins and shows what dropped', async ({ page }) => {
  await page.goto('/shop')
  await page.getByRole('button', { name: /Turn the crank/ }).click()
  await expect(page.locator('.sh-card:not(.rest)')).toBeVisible({ timeout: 5000 })
  const shop = await saved(page)
  const pick = Object.keys(shop.shelf).length === 1
  expect(shop.coins).toBe(START_COINS - 2)
  // either a pick landed on the shelf, or the lucky one in six: an unlock or an avatar
  expect(pick || shop.owned.length === 1 || shop.avatars.length === 2).toBe(true)
  if (pick) await expect(page.locator('.sh-shelf li.found')).toHaveCount(1)
})

test('with the colour unlock, the chosen colour is used here, after a reload and on the home page', async ({ page }) => {
  await withShop(page, { coins: 3, owned: ['colour'] })
  await page.goto('/shop')
  for (const colour of ['blue', 'red']) {
    await page.getByRole('button', { name: colour, exact: true }).click()
    await expect(page.locator('html')).toHaveAttribute('data-accent', colour)
  }
  for (const path of ['/shop', '/']) {
    await page.goto(path)
    await expect(page.locator('html')).toHaveAttribute('data-accent', 'red')
  }
})

// Not the helpers' page: that one marks the entrance as seen on every load, which is the very thing this undoes.
visitor('replaying the entrance sends a visitor who has seen it back home, where it plays again', async ({ page }) => {
  await withShop(page, { coins: 0, owned: ['entrance'] })
  await page.goto('/shop')
  await page.evaluate(key => sessionStorage.setItem(key, 'seen'), ENTRANCE_SEEN)
  await page.getByRole('link', { name: 'Play' }).click()
  await page.waitForURL(url => url.pathname === '/')
  // the boot script marks it seen again as it starts it, so the classes on <html> are what show it was due
  await expect.poll(() => page.evaluate(() => /\bentrance\b|\bentered\b/.test(document.documentElement.className))).toBe(true)
})

test('on the home page the bar links to the shop with the coin count, and no avatar follows a visitor who has not been there', async ({ page }) => {
  await page.goto('/')
  const link = page.getByRole('link', { name: `Shop, ${START_COINS} coins` })
  await expect(link).toBeVisible()
  await expect(link).toHaveAttribute('href', '/shop')
  await expect(page.locator('.sh-pal')).toHaveCount(0)
})

test('reading a stop to its end pays its coins once, and the count in the bar follows', async ({ page }) => {
  const errors = watchErrors(page)
  const first = STOPS[0].id
  await page.goto('/')
  await stageReady(page)
  await page.evaluate(id => scrollTo(0, window.__sch!.stopY(id, 0.5)), first)
  await page.waitForTimeout((DWELL + 1) * 1000)
  await expect(page.getByRole('link', { name: `Shop, ${START_COINS} coins` })).toBeVisible() // not at the end yet
  await page.evaluate(id => scrollTo(0, window.__sch!.stopY(id, 1)), first)
  await expect(page.getByRole('link', { name: `Shop, ${START_COINS + 2} coins` })).toBeVisible()
  await page.waitForTimeout(1200)
  await expect(page.getByRole('link', { name: `Shop, ${START_COINS + 2} coins` })).toBeVisible() // and only once
  expect((await saved(page)).earned[first]).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  expect(errors).toEqual([])
})

test('opening the music badge pays too', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Listening to/ }).click()
  await expect(page.getByRole('link', { name: `Shop, ${START_COINS + 3} coins` })).toBeVisible()
})

const EMBER = { avatars: ['byte', 'ember'], avatar: 'ember', visited: true }
const palOf = (page: Page) => page.getByRole('button', { name: 'Ember, your avatar. Press to make it bounce' })
const moving = (pal: ReturnType<typeof palOf>) => pal.evaluate(el => el.getAnimations().length > 0)

test('after a visit to the shop, the worn avatar waits in the corner of the home page and bounces when pressed', async ({ page }) => {
  const errors = watchErrors(page)
  await withShop(page, EMBER)
  await page.goto('/')
  const pal = palOf(page)
  await expect(pal).toBeVisible()
  // it is really drawn: the canvas has been sized and painted
  await expect.poll(() => pal.locator('canvas').evaluate((c: HTMLCanvasElement) => c.width > 40 && c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data.some(v => v > 0))).toBe(true)
  expect(await moving(pal)).toBe(false)
  await pal.click()
  expect(await moving(pal)).toBe(true)
  expect(new URL(page.url()).pathname).toBe('/') // the bar's link is the way to the shop now
  expect(errors).toEqual([])
})

test('the avatar says its own line once the reader settles on a stop, and hops when the stop pays', async ({ page }) => {
  await withShop(page, EMBER)
  await page.goto('/')
  await stageReady(page)
  const says = page.locator('.sh-say')
  await expect(says).not.toHaveClass(/\bon\b/)
  await page.evaluate(() => scrollTo(0, window.__sch!.stopY('ares', 0.5)))
  await expect(says).toHaveText('A fire drill? I am the fire.') // Ember's own line for Ares, not the one every avatar has
  await expect(says).toHaveClass(/\bon\b/)
  // the stop's step caption sits just above the avatar: the bubble goes over it, not on it
  expect(await page.evaluate(() => {
    const bubble = document.querySelector('.sh-say')!.getBoundingClientRect(), caption = document.querySelector('#ares .steps')!.getBoundingClientRect()
    return bubble.bottom <= caption.top || bubble.left >= caption.right
  })).toBe(true)
  await page.waitForTimeout((DWELL + 1) * 1000)
  await page.evaluate(() => scrollTo(0, window.__sch!.stopY('ares', 1)))
  await expect(page.locator('.sh-gain')).toHaveText('+2')
  await expect.poll(() => moving(palOf(page))).toBe(true)
})

test('opening the music badge has the avatar name the song', async ({ page }) => {
  await withShop(page, EMBER)
  await page.goto('/')
  await expect(palOf(page)).toBeVisible()
  await page.getByRole('button', { name: /Listening to/ }).click()
  await expect(page.locator('.sh-say')).toHaveText(/^On now: .+, .+\.$/)
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 800 } })

  test('the bar still holds every link beside the music badge, and the shop page is no wider than the screen', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('.m-badge')).toBeVisible()
    const shop = page.getByRole('link', { name: `Shop, ${START_COINS} coins` })
    await expect(shop).toBeVisible()
    for (const link of [shop, page.getByRole('link', { name: 'Contact' })]) {
      const box = (await link.boundingBox())!
      expect(box.x + box.width).toBeLessThanOrEqual(390 - 12) // with some of the page's margin left beside it
    }
    await shop.click()
    await expect(page.locator('.sh-figure.live, .sh-machine.live')).toHaveCount(2)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0)
  })
})

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })

  test('the shop still works, and the avatars are drawn standing still', async ({ page }) => {
    const errors = watchErrors(page)
    await page.goto('/shop')
    const canvas = page.locator('.sh-avatars canvas').first()
    await expect.poll(() => canvas.evaluate((c: HTMLCanvasElement) => c.width > 100 && c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data.some(v => v > 0))).toBe(true)
    await page.getByRole('button', { name: /Turn the crank/ }).click()
    await expect(page.locator('.sh-card:not(.rest)')).toBeVisible()
    expect(errors).toEqual([])
  })

  test('pressing the avatar still answers, by dimming for a moment and not by moving', async ({ page }) => {
    await withShop(page, EMBER)
    await page.goto('/')
    const pal = palOf(page)
    await pal.click()
    const played = await pal.evaluate(el => el.getAnimations().flatMap(animation => (animation.effect as KeyframeEffect).getKeyframes().flatMap(frame => Object.keys(frame))))
    expect(played).toContain('opacity')
    expect(played).not.toContain('translate')
  })
})
