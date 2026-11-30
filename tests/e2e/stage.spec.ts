import { gzipSync } from 'node:zlib'
import { expect, test } from '@playwright/test'
import { STOPS } from '../../lib/schematic/content'
import { patchColours, stageReady, watchErrors } from './helpers'

const initialScripts = (html: string) =>
  [...html.matchAll(/<script[^>]*\ssrc="([^"]+\.js)"[^>]*>/g)].filter(m => !/noModule/i.test(m[0])).map(m => m[1])

test('the stage draws the landing model behind the page', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/')
  await stageReady(page)
  await expect(page.locator('#scene canvas')).toHaveCount(1)
  await expect(page.locator('html')).toHaveClass(/\blive\b.*\bdrawn\b|\bdrawn\b.*\blive\b/)
  await page.waitForTimeout(2600) // the model grows in over about two seconds
  expect((await patchColours(page, { x: 600, y: 500, width: 600, height: 200 })).length).toBeGreaterThan(5)
  await expect(page.locator('#hub-tags a[href="#ares"]')).toBeVisible()
  expect(errors).toEqual([])
})

test('reduced motion: nothing is pinned, and the stage still draws', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await stageReady(page)
  await expect(page.locator('html')).not.toHaveClass(/\blive\b/)
  await expect(page.locator('#scene canvas')).toHaveCount(1)
})

test('without WebGL the page is the text version', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      return type.startsWith('webgl') ? null : (original as (...a: unknown[]) => unknown).call(this, type, ...rest)
    } as typeof original
  })
  const errors = watchErrors(page)
  await page.goto('/', { waitUntil: 'networkidle' })
  await expect(page.locator('#scene')).toHaveCount(0)
  await expect(page.locator('html')).not.toHaveClass(/\blive\b/)
  await expect(page.locator('h1')).toBeVisible()
  await expect(page.locator('#mail')).toBeVisible()
  expect(errors).toEqual([])
})

test('if the 3D code fails to download, the page falls back to the text', async ({ page, request }) => {
  const initial = initialScripts(await (await request.get('/')).text())
  await page.route('**/*.js', route => (initial.includes(new URL(route.request().url()).pathname) ? route.continue() : route.abort()))
  await page.goto('/')
  await expect(page.locator('html')).not.toHaveClass(/\blive\b/)
  for (const stop of STOPS) await expect(page.locator(`#${stop.id} h2`)).toBeVisible()
})

test('initial JavaScript stays within 150 kB gzipped', async ({ request }) => {
  const scripts = initialScripts(await (await request.get('/')).text())
  expect(scripts.length).toBeGreaterThan(0)
  let total = 0
  for (const src of scripts) total += gzipSync(await (await request.get(src)).body()).length
  console.log(`initial JavaScript: ${(total / 1024).toFixed(1)} kB gzipped`)
  expect(total).toBeLessThanOrEqual(150 * 1024)
})

test('the biggest thing on screen paints with the page, not after the intro', async ({ page }) => {
  await page.goto('/')
  await stageReady(page)
  await page.waitForTimeout(2500)
  const delay = await page.evaluate(() => new Promise<number>(resolve => {
    new PerformanceObserver(list => {
      const largest = list.getEntries().at(-1)!
      resolve(largest.startTime - performance.getEntriesByName('first-contentful-paint')[0].startTime)
    }).observe({ type: 'largest-contentful-paint', buffered: true })
  }))
  expect(delay).toBeLessThan(300)
})

test('a browser that reports a major performance caveat gets the text version', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext as (...args: unknown[]) => unknown
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: unknown[]) {
      // what a browser does when it could only draw badly and the page asks not to accept that
      if (String(args[0]).startsWith('webgl') && (args[1] as WebGLContextAttributes | undefined)?.failIfMajorPerformanceCaveat) return null
      return original.apply(this, args)
    } as typeof HTMLCanvasElement.prototype.getContext
  })
  await page.goto('/', { waitUntil: 'networkidle' })
  await expect(page.locator('html')).not.toHaveClass(/\blive\b/)
  await expect(page.locator('#scene')).toHaveCount(0)
})
