import { STOPS } from '../../lib/schematic/content'
import { expect, test, patchColours, stageReady, watchErrors } from './helpers'

test('CareRelay plays: caption, legend, labels and drawing follow the scroll', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/')
  await stageReady(page)
  expect(await page.evaluate(() => window.__sch!.stops)).toContain('carerelay')
  await page.evaluate(() => scrollTo(0, window.__sch!.stopY('carerelay', 0.5)))
  await expect(page.locator('#carerelay .steps li.on')).toHaveText('It fans out again. Wellness covers the wait, Next Steps looks for specialists.')
  await expect(page.locator('#carerelay .agents li.done')).toHaveCount(4)
  expect(await page.locator('#carerelay .tags li').count()).toBeGreaterThan(8)
  await page.waitForTimeout(600)
  expect((await patchColours(page, { x: 500, y: 350, width: 600, height: 300 })).length).toBeGreaterThan(5)
  expect(errors).toEqual([])
})

test('the top bar turns to ink only when the contact block is under it', async ({ page }) => {
  await page.goto('/')
  await stageReady(page)
  // on a normal window the block waits under the wall at the end of the page, and fills the screen once that is open
  await page.evaluate(() => {
    const ending = document.querySelector<HTMLElement>('.ending')!
    scrollTo(0, ending.getBoundingClientRect().top + scrollY + 0.6 * (ending.offsetHeight - innerHeight))
  })
  await page.waitForTimeout(500)
  await expect(page.locator('.bar')).not.toHaveClass(/\bink\b/)
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
  await expect(page.locator('.bar')).toHaveClass(/\bink\b/)

  await page.setViewportSize({ width: 1440, height: 240 }) // shorter than the block itself: no wall, and it reaches the bar
  await page.waitForTimeout(500)
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
  await expect(page.locator('.bar')).toHaveClass(/\bink\b/)
})

test('all seven stops play in order, with no errors across the whole page', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/')
  await stageReady(page)
  expect(await page.evaluate(() => window.__sch!.stops)).toEqual(STOPS.map(stop => stop.id))
  const height = await page.evaluate(() => document.documentElement.scrollHeight)
  for (let y = 0; y <= height; y += 600) {
    await page.evaluate(to => scrollTo(0, to), y)
    await page.waitForTimeout(40)
  }
  // a stop that throws is switched off and listed with a leading "!"
  expect(await page.evaluate(() => window.__sch!.stops)).toEqual(STOPS.map(stop => stop.id))
  for (const stop of STOPS) {
    await page.evaluate(id => scrollTo(0, window.__sch!.stopY(id, 0.99)), stop.id)
    await expect(page.locator(`#${stop.id} .steps li.on`)).toHaveText(stop.steps[stop.steps.length - 1])
  }
  expect(errors).toEqual([])
})

test('which labels clear the text does not depend on when the page was measured', async ({ page }) => {
  await page.goto('/')
  await stageReady(page)
  // re-measure before the stop has been revealed, as a window resize would
  await page.setViewportSize({ width: 1439, height: 900 })
  await page.waitForTimeout(200)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.waitForTimeout(1500)
  await page.evaluate(() => scrollTo(0, window.__sch!.stopY('yolo', 1)))
  // this label clears the paragraph by 11px once the text has settled
  await expect.poll(async () => Number(await page.locator('#yolo .tags li', { hasText: 'Question' }).evaluate(li => (li as HTMLElement).style.opacity))).toBeGreaterThan(0.5)
})

test('off duty goes from Mumbai to Austin to Dallas, with the Texas labels clear of each other', async ({ page }) => {
  await page.goto('/')
  await stageReady(page)
  await expect(page.locator('main')).not.toContainText(/placeholder/i)
  const label = (name: string) => page.locator('#offduty .tags li', { hasText: new RegExp(`^${name}$`) })
  const opacity = (name: string) => async () => Number(await label(name).evaluate(li => (li as HTMLElement).style.opacity))
  await page.evaluate(() => scrollTo(0, window.__sch!.stopY('offduty', 0.1)))
  await expect.poll(opacity('Mumbai')).toBeGreaterThan(0.4)
  await page.evaluate(() => scrollTo(0, window.__sch!.stopY('offduty', 1)))
  for (const name of ['Austin', 'Dallas']) await expect.poll(opacity(name), { message: name }).toBeGreaterThan(0.4)
  const [a, d] = [await label('Austin').boundingBox(), await label('Dallas').boundingBox()]
  expect(a!.x + a!.width <= d!.x || d!.x + d!.width <= a!.x || a!.y + a!.height <= d!.y || d!.y + d!.height <= a!.y, JSON.stringify({ a, d })).toBe(true)
})

test('a project heading stretches while the page moves fast, and settles back', async ({ page }) => {
  await page.goto('/')
  await stageReady(page)
  await page.evaluate(() => scrollTo(0, window.__sch!.stopY('ares', 0.2)))
  const scale = () => page.locator('#ares h2').evaluate(el => (el as HTMLElement).style.scale)
  await expect.poll(scale).toBe('')
  await page.mouse.move(700, 450)
  const stretched = page.waitForFunction(() => document.querySelector<HTMLElement>('#ares h2')!.style.scale !== '', null, { polling: 'raf', timeout: 3000 })
  await page.mouse.wheel(0, 700)
  await stretched
  await expect.poll(scale, { timeout: 4000 }).toBe('')
})

test('a resize in the middle of a project does not count as scrolling fast', async ({ page }) => {
  await page.goto('/')
  await stageReady(page)
  await page.evaluate(() => scrollTo(0, window.__sch!.stopY('bsg', 0.5)))
  await page.waitForTimeout(1200)
  // remember any stretch the heading is given from here on, however briefly
  await page.evaluate(() => {
    const heading = document.querySelector<HTMLElement>('#bsg h2')!
    new MutationObserver(() => { if (heading.style.scale) document.body.dataset.stretched = heading.style.scale })
      .observe(heading, { attributes: true, attributeFilter: ['style'] })
  })
  await page.setViewportSize({ width: 900, height: 760 })
  await page.waitForTimeout(900)
  expect(await page.evaluate(() => document.body.dataset.stretched ?? '')).toBe('')
})
