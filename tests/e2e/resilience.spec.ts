import { type Page } from '@playwright/test'
import { STOPS } from '../../lib/schematic/content'
import { expect, test, patchColours, stageReady, watchErrors } from './helpers'

const bsg = STOPS.find(stop => stop.id === 'bsg')!
const BSG_HALF = bsg.steps[4] // the caption showing half way through BSG

async function open(page: Page, path = '/') {
  await page.goto(path)
  await stageReady(page)
}

const to = (page: Page, id: string, q: number) => page.evaluate(([i, p]) => scrollTo(0, window.__sch!.stopY(i as string, p as number)), [id, q])
const noSidewaysScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)

test('losing the graphics context mid-page leaves the text page, with no errors', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(String(error)))
  await open(page)
  await to(page, 'bsg', 0.5)
  await page.evaluate(() => document.querySelector<HTMLCanvasElement>('#scene canvas')!.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext())
  await expect(page.locator('html')).not.toHaveClass(/\blive\b/)
  await expect(page.locator('#scene')).toHaveCount(0)
  for (const stop of STOPS) await expect(page.locator(`#${stop.id} h2`)).toBeVisible()
  await expect(page.locator('#bsg .steps li').first()).toBeVisible()
  expect(errors).toEqual([])
})

test('a reload mid-page comes back to the same stop and caption', async ({ page }) => {
  await open(page)
  await to(page, 'bsg', 0.5)
  await expect(page.locator('#bsg .steps li.on')).toHaveText(BSG_HALF)
  await page.reload()
  await stageReady(page)
  await expect(page.locator('#bsg .steps li.on')).toHaveText(BSG_HALF)
  await expect(page.locator('#bsg .sys-pin')).toHaveClass(/\bin\b/)
})

test('turning a wide window into a phone keeps the reader in the same stop', async ({ page }) => {
  await open(page)
  await to(page, 'bsg', 0.5)
  await expect(page.locator('#bsg .steps li.on')).toHaveText(BSG_HALF)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(1200)
  await expect(page.locator('#bsg .steps li.on')).toHaveText(BSG_HALF)
  await expect(page.locator('#bsg .steps li.on')).toBeInViewport()
  expect(await noSidewaysScroll(page)).toBe(true)
})

test('keys scroll, and nav links take the focus where they go', async ({ page }) => {
  await open(page)
  await page.waitForTimeout(500)
  await page.keyboard.press('PageDown')
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(300)
  await page.keyboard.press('End')
  await expect(page.locator('#contact h2')).toBeInViewport()
  await page.keyboard.press('Home')
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)

  await page.getByRole('link', { name: 'Contact' }).click()
  await expect(page.locator('#contact-h')).toBeFocused({ timeout: 2000 })
  await expect(page.locator('#contact-h')).toBeInViewport()
})

test('a landing label takes the reader into its stop', async ({ page }) => {
  await open(page)
  await page.waitForTimeout(2800) // the labels fade in with the model
  await page.locator('#hub-tags a[href="#ares"]').click()
  await expect(page.locator('#ares-h')).toBeFocused({ timeout: 3000 })
  await expect(page.locator('#ares .steps li.on')).toHaveText(STOPS.find(stop => stop.id === 'ares')!.steps[0])
})

test('reduced motion: nothing is pinned and the drawings still show', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page)
  const sticky = await page.locator('.sys-pin, .deck-pin, .hero-pin').evaluateAll(els => els.filter(el => getComputedStyle(el).position === 'sticky').length)
  expect(sticky).toBe(0)
  await page.locator('#carerelay .steps').scrollIntoViewIfNeeded()
  await page.waitForTimeout(800)
  expect((await patchColours(page, { x: 500, y: 100, width: 800, height: 500 })).length).toBeGreaterThan(3)
})

test('drawing a frame stays cheap across the whole page', async ({ page }) => {
  await open(page)
  const frames: number[] = []
  const height = await page.evaluate(() => document.documentElement.scrollHeight)
  for (let y = 0; y <= height; y += 450) {
    await page.evaluate(at => scrollTo(0, at), y)
    await page.waitForTimeout(100)
    frames.push(...(await page.evaluate(() => window.__sch!.frameMs.splice(0))))
  }
  frames.sort((a, b) => a - b)
  const p95 = frames[Math.floor(frames.length * 0.95)]
  console.log(`frame CPU time: median ${frames[Math.floor(frames.length / 2)].toFixed(2)} ms, p95 ${p95.toFixed(2)} ms over ${frames.length} frames`)
  expect(frames.length).toBeGreaterThan(200)
  expect(p95).toBeLessThan(6)
})

test('watching the page does not log errors while it resizes', async ({ page }) => {
  const errors = watchErrors(page)
  await open(page)
  for (const [width, height] of [[1000, 700], [390, 844], [844, 390], [1440, 900]]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(400)
    expect(await noSidewaysScroll(page), `${width}x${height}`).toBe(true)
  }
  expect(errors).toEqual([])
})

const loseContext = (page: Page) =>
  page.evaluate(() => document.querySelector<HTMLCanvasElement>('#scene canvas')!.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext())

test('if the graphics context is lost, the reader stays on the section they were reading', async ({ page }) => {
  await open(page)
  await to(page, 'bsg', 0.5)
  await page.waitForTimeout(400)
  await loseContext(page)
  await expect(page.locator('#scene')).toHaveCount(0)
  await expect(page.locator('#bsg h2')).toBeInViewport()
})

test('a shared link still lands on its stop when the 3D fails to download', async ({ page, request }) => {
  const html = await (await request.get('/')).text()
  const initial = [...html.matchAll(/<script[^>]*\ssrc="([^"]+\.js)"[^>]*>/g)].map(match => match[1])
  await page.route('**/*.js', async route => {
    if (initial.includes(new URL(route.request().url()).pathname)) return route.continue()
    await new Promise(resolve => setTimeout(resolve, 800)) // fails after the browser has jumped to the link
    return route.abort()
  })
  await page.goto('/#bsg')
  await expect(page.locator('html')).not.toHaveClass(/\blive\b/)
  await expect(page.locator('#bsg h2')).toBeInViewport()
})

test('rotating while looking at a photo row keeps you on it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await open(page)
  const row = page.locator('#yolo + .shots')
  await row.evaluate(el => el.scrollIntoView({ block: 'center' }))
  await page.waitForTimeout(600)
  await page.setViewportSize({ width: 844, height: 390 })
  await page.waitForTimeout(1200)
  await expect(row).toBeInViewport()
})

test('a phone whose browser toolbar shortens the screen reloads to the same caption', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => Object.defineProperty(window, 'innerHeight', { get: () => 760, configurable: true }))
  await open(page)
  await to(page, 'bsg', 0.5)
  await expect(page.locator('#bsg .steps li.on')).toHaveText(BSG_HALF)
  await page.reload()
  await stageReady(page)
  await page.waitForTimeout(500)
  await expect(page.locator('#bsg .steps li.on')).toHaveText(BSG_HALF)
})

test('the landing links leave the tab order once they have faded', async ({ page }) => {
  await open(page)
  await page.waitForTimeout(2800)
  await expect(page.locator('#hub-tags a').first()).toBeVisible()
  await page.evaluate(() => scrollTo(0, 5000))
  await expect(page.locator('#hub-tags a').first()).toBeHidden()
})

test('if a graphics context is refused after the layout was pinned, the page unpins', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext as (...args: unknown[]) => unknown
    let probes = 0
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: unknown[]) {
      const strict = (args[1] as WebGLContextAttributes | undefined)?.failIfMajorPerformanceCaveat
      if (strict && ++probes > 1) return null
      return original.apply(this, args)
    } as typeof HTMLCanvasElement.prototype.getContext
  })
  await page.goto('/', { waitUntil: 'networkidle' })
  await expect(page.locator('html')).not.toHaveClass(/\blive\b/)
})

test('if the app’s scripts fail to load, nothing is left waiting off screen for them', async ({ page }) => {
  await page.route('**/_next/static/**/*.js', route => route.abort())
  await page.goto('/')
  await expect(page.locator('html')).not.toHaveClass(/\blive\b/)
  for (const face of await page.locator('.face').all()) {
    await face.scrollIntoViewIfNeeded()
    await expect(face).toBeInViewport()
  }
})
