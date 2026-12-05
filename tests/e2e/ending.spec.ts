import { type Page } from '@playwright/test'
import { expect, patchCounts, stageReady, test, watchErrors } from './helpers'

type Clip = { x: number; y: number; width: number; height: number }

/** Scrolls to `p` of the way through the wall at the end of the page: 0 where it pins, 1 where Contact is open. */
const toWall = (page: Page, p: number) => page.evaluate(at => {
  const ending = document.querySelector<HTMLElement>('.ending')!
  scrollTo(0, ending.getBoundingClientRect().top + scrollY + at * (ending.offsetHeight - innerHeight))
}, p)

/** How far the page still is from its end, in px. */
const fromEnd = (page: Page) => page.evaluate(() => Math.round(document.documentElement.scrollHeight - innerHeight - scrollY))

/** The page's accent and background, which change from load to load, as [r, g, b]. */
const tones = (page: Page) => page.evaluate(() => {
  const css = getComputedStyle(document.documentElement)
  const rgb = (name: string) => {
    const n = parseInt(css.getPropertyValue(name).trim().slice(1), 16)
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  }
  return { accent: rgb('--accent'), bg: rgb('--bg') }
})

/** The share of a patch of the screen, 0 to 1, within `by` of `rgb` in every channel. */
async function share(page: Page, clip: Clip, rgb: number[], by = 30) {
  const counts = await patchCounts(page, clip)
  const all = counts.reduce((sum, [, n]) => sum + n, 0)
  return counts.filter(([c]) => c.every((v, i) => Math.abs(v - rgb[i]) <= by)).reduce((sum, [, n]) => sum + n, 0) / all
}

/** The height, on screen, of a strip of the contact block that is nothing but its colour: between its heading and its links. */
const plainY = (page: Page) => page.evaluate(() => {
  const head = document.querySelector('#contact h2')!.getBoundingClientRect()
  const links = document.querySelector('#contact .reach')!.getBoundingClientRect()
  return Math.round((head.bottom + links.top) / 2)
})

/** Opens the page at `p` of the way through the wall, once the wall is drawn. */
async function atWall(page: Page, p: number) {
  await page.goto('/')
  await stageReady(page)
  await toWall(page, p)
  await expect(page.locator('.ending')).toHaveClass(/\bdrawn\b/, { timeout: 10_000 })
  await page.waitForTimeout(400)
}

test('the page ends on a wall laid over the contact block, which the end opens', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/')
  await expect(page.locator('main > :last-child')).toHaveClass(/\bending\b/)
  await expect(page.locator('.ending > #contact')).toHaveCount(1)
  await expect(page.locator('.ending .carve')).toHaveAttribute('aria-hidden', 'true')
  await stageReady(page)
  await page.mouse.move(150, 150) // Blue and Red go with the cursor, well away from what is measured
  await toWall(page, 0.02)
  await expect(page.locator('.ending')).toHaveClass(/\bdrawn\b/, { timeout: 10_000 })
  await page.waitForTimeout(400)
  const { accent, bg } = await tones(page)
  const y = await plainY(page)
  const strip = { x: 360, y: y - 8, width: 900, height: 16 }
  expect(await share(page, strip, accent)).toBeLessThan(0.02)
  expect(await share(page, strip, bg)).toBeGreaterThan(0.5)

  await toWall(page, 1)
  await page.waitForTimeout(500)
  expect(await share(page, strip, accent)).toBeGreaterThan(0.9)
  await expect(page.locator('#contact h2')).toBeInViewport()
  expect(errors).toEqual([])
})

test('Hollow Purple cuts through to Contact where the cursor passes, and the cut closes again', async ({ page }) => {
  await atWall(page, 0.3)
  const { accent } = await tones(page)
  const y = await plainY(page)
  await page.mouse.move(260, y)
  await page.mouse.move(1180, y, { steps: 30 })
  await page.waitForTimeout(400)
  const cut = { x: 640, y: y - 8, width: 160, height: 16 } // on the path, far from where the cursor stopped
  expect(await share(page, cut, accent, 40)).toBeGreaterThan(0.5)
  await page.waitForTimeout(6000)
  expect(await share(page, cut, accent, 40)).toBeLessThan(0.05)
})

test('the wall takes clicks until Hollow Purple is made, then lets them through to Contact', async ({ page }) => {
  await atWall(page, 0.02)
  const box = (await page.locator('#contact .links a').first().boundingBox())!
  const x = box.x + box.width / 2, y = box.y + box.height / 2
  const hit = () => page.evaluate(([px, py]) => document.elementFromPoint(px, py)?.closest('.carve, #contact')?.className ?? '', [x, y])
  expect(await hit()).toMatch(/\bcarve\b/)
  await toWall(page, 0.3)
  await page.mouse.move(x, y)
  await page.waitForTimeout(300)
  expect(await hit()).toMatch(/\bcontact\b/)
})

test('until a mouse or a wheel has shown where the cursor is, the wall takes clicks', async ({ page }) => {
  await atWall(page, 0.3) // no mouse has moved on this page
  const box = (await page.locator('#contact .links a').first().boundingBox())!
  const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('.carve, #contact')?.className ?? '', [box.x + box.width / 2, box.y + box.height / 2])
  expect(hit).toMatch(/\bcarve\b/)
})

test('a cursor that has rested since the top of the page is where Hollow Purple starts', async ({ page }) => {
  await atWall(page, 0.3)
  const y = await plainY(page)
  await page.goto('/') // a fresh page, on which the cursor moves only up here, long before the wall
  await stageReady(page)
  await page.mouse.move(300, y)
  await toWall(page, 0.3)
  await expect(page.locator('.ending')).toHaveClass(/\bdrawn\b/, { timeout: 10_000 })
  await page.waitForTimeout(400)
  // inside the hole's rim, clear of the glow at its heart
  expect(await share(page, { x: 330, y: y - 4, width: 16, height: 8 }, (await tones(page)).accent)).toBeGreaterThan(0.8)
})

test('after a finger touches the screen, the wall takes taps until the end, and a moving mouse gets its way back', async ({ page }) => {
  await atWall(page, 0.3)
  const box = (await page.locator('#contact .links a').first().boundingBox())!
  const x = box.x + box.width / 2, y = box.y + box.height / 2
  const hit = () => page.evaluate(([px, py]) => document.elementFromPoint(px, py)?.closest('.carve, #contact')?.className ?? '', [x, y])
  await page.mouse.move(x, y)
  await page.waitForTimeout(300)
  expect(await hit()).toMatch(/\bcontact\b/)
  // a laptop with a touch screen: its pointer is fine, but a finger has no cursor to carve with
  await page.evaluate(() => dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', clientX: 700, clientY: 400 })))
  await page.waitForTimeout(150)
  expect(await hit()).toMatch(/\bcarve\b/)
  await page.mouse.move(x + 2, y)
  await page.waitForTimeout(300)
  expect(await hit()).toMatch(/\bcontact\b/)
})

test('the Contact link lands with the wall wide open and the bar in ink', async ({ page }) => {
  await page.goto('/')
  await stageReady(page)
  await page.locator('.bar nav a', { hasText: 'Contact' }).click()
  await expect(page.locator('#contact-h')).toBeFocused({ timeout: 8000 })
  await expect.poll(() => fromEnd(page)).toBeLessThanOrEqual(1)
  await expect(page.locator('.bar')).toHaveClass(/\bink\b/)
  await page.waitForTimeout(500)
  const y = await plainY(page)
  expect(await share(page, { x: 360, y: y - 8, width: 900, height: 16 }, (await tones(page)).accent)).toBeGreaterThan(0.9)
})

test('a link straight to #contact lands with the wall wide open', async ({ page }) => {
  await page.goto('/#contact')
  await stageReady(page)
  await expect(page.locator('.ending')).toHaveClass(/\bdrawn\b/, { timeout: 10_000 })
  await expect.poll(() => fromEnd(page)).toBeLessThanOrEqual(1)
  await page.waitForTimeout(500)
  const y = await plainY(page)
  expect(await share(page, { x: 360, y: y - 8, width: 900, height: 16 }, (await tones(page)).accent)).toBeGreaterThan(0.9)
})

test('tabbing into the contact block opens the wall', async ({ page }) => {
  await atWall(page, 0.3)
  await page.evaluate(() => document.getElementById('music-h')!.focus({ preventScroll: true })) // the stop before Contact
  await page.keyboard.press('Tab')
  await expect(page.locator('#contact :focus')).toHaveCount(1)
  await expect.poll(() => fromEnd(page)).toBeLessThanOrEqual(1)
})

test('a screen that grows a little after the page is laid out is all wall, and the end opens all of it', async ({ page }) => {
  // a phone's toolbar going away makes the screen up to 90 px taller, and the page is not laid out again for that
  await page.goto('/')
  await stageReady(page)
  await page.evaluate(() => document.fonts.ready.then(() => undefined)) // so nothing lays the page out again later
  await page.setViewportSize({ width: 1440, height: 980 })
  await page.mouse.move(150, 150)
  await toWall(page, 0.02)
  await expect(page.locator('.ending')).toHaveClass(/\bdrawn\b/, { timeout: 10_000 })
  await page.waitForTimeout(400)
  const { accent } = await tones(page)
  expect(await share(page, { x: 360, y: 915, width: 900, height: 50 }, accent)).toBeLessThan(0.02) // the foot of the screen too
  await toWall(page, 1)
  await page.waitForTimeout(500)
  expect(await share(page, { x: 360, y: 62, width: 900, height: 12 }, accent)).toBeGreaterThan(0.9) // and its head, under the bar
  await expect(page.locator('.bar')).toHaveClass(/\bink\b/)
})

test('when the page above the wall changes height, the bar still turns to ink only at the end, and the end opens wide', async ({ page }) => {
  // the music block grows and shrinks as Last.fm answers; a block of empty space stands in for it
  await page.goto('/')
  await stageReady(page)
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  await page.evaluate(() => {
    const pad = document.createElement('div')
    pad.id = 'pad'
    pad.style.height = '300px'
    document.querySelector('.ending')!.before(pad)
  })
  await toWall(page, 0.3)
  await expect(page.locator('.ending')).toHaveClass(/\bdrawn\b/, { timeout: 10_000 })
  await toWall(page, 0.97)
  await page.waitForTimeout(300)
  await expect(page.locator('.bar')).not.toHaveClass(/\bink\b/)
  await page.evaluate(() => document.getElementById('pad')!.remove())
  await toWall(page, 1)
  await page.waitForTimeout(500)
  expect(await share(page, { x: 40, y: 840, width: 200, height: 40 }, (await tones(page)).accent)).toBeGreaterThan(0.9) // a far corner
  await expect(page.locator('.bar')).toHaveClass(/\bink\b/)
})

test('with reduced motion the page ends on the contact block as it was', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const heights = await page.evaluate(() => [document.querySelector<HTMLElement>('.ending')!.offsetHeight, document.getElementById('contact')!.offsetHeight])
  expect(heights[0]).toBe(heights[1])
  await expect(page.locator('.carve')).toBeHidden()
})

test('a short window keeps the plain ending', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 420 })
  await page.goto('/')
  await stageReady(page)
  const heights = await page.evaluate(() => [document.querySelector<HTMLElement>('.ending')!.offsetHeight, document.getElementById('contact')!.offsetHeight])
  expect(heights[0]).toBe(heights[1])
  await expect(page.locator('.carve')).toBeHidden()
})

test('losing the wall\'s graphics context leaves the plain contact block, with no errors', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(String(error)))
  await atWall(page, 0.3)
  await page.evaluate(() => document.querySelector<HTMLCanvasElement>('.carve canvas')!.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext())
  await expect(page.locator('.ending')).toHaveClass(/\bflat\b/)
  await expect(page.locator('.carve')).toBeHidden()
  await expect(page.locator('#contact h2')).toBeInViewport()
  expect(errors).toEqual([])
})

test('carving holds the frame rate', async ({ page }) => {
  await atWall(page, 0.3)
  await page.mouse.move(700, 450)
  const measuring = page.evaluate(() => new Promise<number>(done => {
    let frames = 0
    const start = performance.now()
    const count = (now: number) => {
      frames++
      if (now - start < 2000) requestAnimationFrame(count)
      else done((frames * 1000) / (now - start))
    }
    requestAnimationFrame(count)
  }))
  for (let i = 0; i < 40; i++) await page.mouse.move(720 + 320 * Math.cos(i / 4), 450 + 220 * Math.sin(i / 4), { steps: 3 })
  const fps = await measuring
  console.log(`carving: ${fps.toFixed(1)} frames a second`)
  expect(fps).toBeGreaterThan(50)
})
