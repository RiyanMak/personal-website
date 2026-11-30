// These arrive as a first-time visitor, so they use Playwright's own `test`, not the returning one in helpers.
import { expect, test, type Page } from '@playwright/test'
import { stageReady, watchErrors } from './helpers'

const html = (page: Page) => page.locator('html')
const ENTERING = /\bentrance\b/
/** What the reader would actually click at the middle of an element. */
const onTop = (page: Page, selector: string) => page.locator(selector).first().evaluate(el => {
  const box = el.getBoundingClientRect()
  return el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2))
})
const arrive = async (page: Page, path = '/') => {
  await page.goto(path)
  await stageReady(page)
}

test('a first visit opens on the entrance, welcomes, and hands over to the page', async ({ page }) => {
  const errors = watchErrors(page)
  await arrive(page)
  await expect(html(page)).toHaveClass(ENTERING)
  expect(await onTop(page, 'h1'), 'the page is behind the entrance').toBe(false)
  expect(await onTop(page, '.bar .mark'), 'the name and links stay reachable').toBe(true)
  await expect(html(page)).toHaveAttribute('data-entrance', 'words', { timeout: 8000 })
  await expect(page.getByText('Welcome to my world.')).toBeVisible()
  await expect(html(page)).not.toHaveClass(ENTERING, { timeout: 8000 })
  await expect(page.getByText('Welcome to my world.')).toBeHidden()
  expect(await onTop(page, 'h1')).toBe(true)
  expect(errors).toEqual([])
})

test('a key skips it at once, and it does not come back on reload', async ({ page }) => {
  await arrive(page)
  await expect(html(page)).toHaveClass(ENTERING)
  await page.keyboard.press('Escape')
  await expect(html(page)).not.toHaveClass(ENTERING, { timeout: 500 })
  await page.reload()
  await stageReady(page)
  await expect(html(page)).not.toHaveClass(ENTERING)
})

test('scrolling skips it', async ({ page }) => {
  await arrive(page)
  await expect(html(page)).toHaveClass(ENTERING)
  await page.mouse.wheel(0, 600)
  await expect(html(page)).not.toHaveClass(ENTERING, { timeout: 1000 })
})

test('a top bar link works straight through it', async ({ page }) => {
  await arrive(page)
  await page.locator('.bar nav a', { hasText: 'Contact' }).click()
  await expect(html(page)).not.toHaveClass(ENTERING)
  await expect.poll(() => page.locator('#contact').evaluate(el => el.getBoundingClientRect().top), { timeout: 8000 }).toBeLessThan(200)
})

test('no entrance with reduced motion, or for a link into the page', async ({ page }) => {
  await arrive(page, '/#contact')
  await expect(html(page)).not.toHaveClass(ENTERING)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await arrive(page)
  await expect(html(page)).not.toHaveClass(ENTERING)
})

test('a key skips it even before the 3D has started, and that counts as the visit', async ({ page }) => {
  await page.route('**/_next/static/**/*.js', route => route.abort())
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await expect(html(page)).toHaveClass(ENTERING)
  await page.keyboard.press('Space')
  await expect(html(page)).not.toHaveClass(ENTERING, { timeout: 500 })
  await page.waitForTimeout(400)
  expect(await page.evaluate(() => scrollY), 'the skip must not also scroll the page').toBe(0)
  await page.reload({ waitUntil: 'domcontentloaded' })
  // read once, not retried: a covered page would uncover itself after a moment and hide the fault
  expect(await page.evaluate(() => document.documentElement.classList.contains('entrance'))).toBe(false)
})

test('skipping with the space bar leaves the reader at the top, and the key then scrolls as usual', async ({ page }) => {
  await arrive(page)
  await expect(html(page)).toHaveAttribute('data-entrance', /playing|words/)
  await page.keyboard.press('Space')
  await expect(html(page)).not.toHaveClass(ENTERING, { timeout: 500 })
  await page.waitForTimeout(700)
  expect(await page.evaluate(() => scrollY)).toBe(0)
  await page.keyboard.press('Space')
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(200)
})

test('another page does not use up the entrance', async ({ page }) => {
  await page.goto('/projects')
  await arrive(page)
  await expect(html(page)).toHaveClass(ENTERING)
})

test('on a phone the full name stays on screen while the entrance plays', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 })
  await arrive(page)
  await expect(html(page)).toHaveClass(ENTERING)
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 664 })
    await expect(page.locator('.bar .mark .full')).toBeVisible()
    const mark = (await page.locator('.bar .mark').boundingBox())!, nav = (await page.locator('.bar nav').boundingBox())!
    expect(mark.x + mark.width, `${width}: name against links`).toBeLessThanOrEqual(nav.x)
    expect(nav.x + nav.width, `${width}: links on screen`).toBeLessThanOrEqual(width)
  }
})

test('if the 3D is slow or never arrives, the wait is short and the page is shown', async ({ page }) => {
  await page.route('**/_next/static/**/*.js', route => route.abort())
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await expect(html(page)).toHaveClass(ENTERING)
  // PRODUCT.md: a loading moment under 2 seconds
  await expect(html(page)).not.toHaveClass(ENTERING, { timeout: 2300 })
  expect(await onTop(page, 'h1')).toBe(true)
})
