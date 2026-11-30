import { type Page } from '@playwright/test'
import { STOPS } from '../../lib/schematic/content'
import { expect, test, stageReady, watchErrors } from './helpers'

const won = STOPS.filter(stop => stop.award)

async function atAwards(page: Page) {
  await page.goto('/')
  await stageReady(page)
  await page.evaluate(() => document.getElementById('awards')!.scrollIntoView())
  await expect(page.locator('#awards')).toHaveClass(/\bdrawn\b/)
}

/** How many pixels of a part of the word are the bright blue of the eyes. Fractions of the stage. */
async function blue(page: Page, x: number, y: number, w: number, h: number) {
  const box = (await page.locator('#awards canvas').boundingBox())!
  const png = (await page.screenshot({ clip: { x: box.x + box.width * x, y: box.y + box.height * y, width: box.width * w, height: box.height * h } })).toString('base64')
  return page.evaluate(async data => {
    const img = new Image()
    img.src = `data:image/png;base64,${data}`
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = img.width
    canvas.height = img.height
    const g = canvas.getContext('2d')!
    g.drawImage(img, 0, 0)
    const pixels = g.getImageData(0, 0, img.width, img.height).data
    let count = 0
    for (let i = 0; i < pixels.length; i += 4) if (pixels[i + 2] > 170 && pixels[i + 2] > pixels[i] + 30) count++
    return count
  }, png)
}

test('the placings are listed between Leading and Off duty', async ({ page }) => {
  await page.goto('/')
  const order = await page.locator('main > section').evaluateAll(all => all.map(s => s.id))
  expect(order.indexOf('awards')).toBe(order.indexOf('leading') + 1)
  expect(order.indexOf('offduty')).toBe(order.indexOf('awards') + 1)
  await expect(page.getByRole('heading', { name: 'Awards' })).toHaveCount(1)
  const rows = page.locator('#awards li')
  await expect(rows).toHaveCount(won.length)
  for (const [i, stop] of won.entries()) {
    await expect(rows.nth(i)).toContainText(stop.name)
    await expect(rows.nth(i)).toContainText(stop.award!)
  }
})

test('the three winning photos are shown the same size, on a desktop and a phone', async ({ page }) => {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport)
    await page.goto('/')
    const sizes = await page.locator('#awards li img').evaluateAll(all => all.map(img => [Math.round(img.getBoundingClientRect().width), Math.round(img.getBoundingClientRect().height)]))
    expect(sizes).toHaveLength(won.length)
    for (const [width, height] of sizes) {
      expect(Math.abs(width - sizes[0][0]), `${viewport.width}: widths ${sizes.join(' ')}`).toBeLessThanOrEqual(1)
      expect(Math.abs(height - sizes[0][1]), `${viewport.width}: heights ${sizes.join(' ')}`).toBeLessThanOrEqual(1)
    }
  }
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('the word and the placings still show', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('#awards .awards-word')).toBeVisible()
    await expect(page.locator('#awards li').first()).toBeVisible()
  })
})

test('the eye wakes where the cursor lingers, in its own blue', async ({ page }) => {
  const errors = watchErrors(page)
  await atAwards(page)
  const box = (await page.locator('#awards canvas').boundingBox())!
  await page.mouse.move(box.x + box.width * 0.5, box.y + 4) // a real cursor, clear of the word: nothing plays by itself
  // whatever it played before the cursor arrived has to close and fade first
  await expect.poll(() => blue(page, 0.16, 0.3, 0.24, 0.4), { timeout: 8000 }).toBeLessThan(500)
  const asleep = await blue(page, 0.16, 0.3, 0.24, 0.4)
  for (let i = 0; i < 40; i++) {
    await page.mouse.move(box.x + box.width * (0.27 + 0.01 * Math.sin(i / 3)), box.y + box.height * 0.5)
    await page.waitForTimeout(50)
  }
  expect(await blue(page, 0.16, 0.3, 0.24, 0.4)).toBeGreaterThan(asleep + 2000)
  expect(errors).toEqual([])
})

test('on a phone, swiping up over the word still scrolls the page', async ({ page }) => {
  await atAwards(page)
  expect(await page.locator('#awards canvas').evaluate(c => getComputedStyle(c).touchAction)).toBe('pan-y')
})

test('with reduced motion the eyes are shown open and held still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await atAwards(page)
  const stage = page.locator('#awards canvas')
  const first = await stage.screenshot()
  await page.waitForTimeout(700)
  expect((await stage.screenshot()).equals(first)).toBe(true)
  expect(await blue(page, 0.16, 0.3, 0.24, 0.4)).toBeGreaterThan(2000)
})

test('on a narrow screen the word takes two lines and each line holds one eye', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' }) // both eyes open, held still
  await atAwards(page)
  expect(await blue(page, 0.36, 0.2, 0.28, 0.2), 'upper line').toBeGreaterThan(1200)
  expect(await blue(page, 0.36, 0.6, 0.28, 0.2), 'lower line').toBeGreaterThan(1200)
})

test('if its graphics context is lost, the written word comes back', async ({ page }) => {
  const errors = watchErrors(page)
  await atAwards(page)
  await page.locator('#awards canvas').evaluate(c => (c as HTMLCanvasElement).getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext())
  await expect(page.locator('#awards')).not.toHaveClass(/\bdrawn\b/)
  await expect(page.locator('#awards .awards-word')).toBeVisible()
  expect(errors).toEqual([])
})

test('a window that only changes height does not stretch the word', async ({ page }) => {
  await atAwards(page)
  await page.setViewportSize({ width: 1440, height: 600 })
  await expect.poll(() => page.locator('#awards canvas').evaluate(node => {
    const c = node as HTMLCanvasElement
    return Math.abs(c.width / c.height - c.clientWidth / c.clientHeight)
  })).toBeLessThan(0.02)
})

test('turning the screen while on Awards stays on Awards', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await atAwards(page)
  await page.waitForTimeout(700) // the page notes where the reader is as it draws
  const onAwards = () => page.locator('#awards').evaluate(el => {
    const box = el.getBoundingClientRect()
    return box.top < innerHeight / 2 && box.bottom > innerHeight / 2
  })
  for (const size of [{ width: 844, height: 390 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(size)
    await page.waitForTimeout(900)
    expect(await onAwards(), `${size.width} wide`).toBe(true)
  }
})

test('once its graphics context is lost, the effect stays stopped', async ({ page }) => {
  await page.addInitScript(() => {
    const draw = WebGL2RenderingContext.prototype.drawArrays
    WebGL2RenderingContext.prototype.drawArrays = function (this: WebGL2RenderingContext, ...args: Parameters<typeof draw>) {
      if ((this.canvas as HTMLCanvasElement).closest('#awards')) document.body.dataset.draws = String(Number(document.body.dataset.draws ?? 0) + 1)
      draw.apply(this, args)
    }
  })
  await atAwards(page)
  await page.locator('#awards canvas').evaluate(c => (c as HTMLCanvasElement).getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext())
  await expect(page.locator('#awards')).not.toHaveClass(/\bdrawn\b/)
  await page.evaluate(() => scrollTo(0, 0))
  await page.waitForTimeout(400)
  await page.evaluate(() => document.getElementById('awards')!.scrollIntoView())
  await page.waitForTimeout(400)
  const draws = () => page.evaluate(() => Number(document.body.dataset.draws ?? 0))
  const before = await draws()
  await page.waitForTimeout(500)
  expect(await draws()).toBe(before)
})
