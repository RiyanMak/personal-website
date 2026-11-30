import { expect, test } from '@playwright/test'
import { patchColours, stageReady, watchErrors } from './helpers'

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
  // on a normal window the block is shorter than the screen and never reaches the bar
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
  await page.waitForTimeout(500)
  await expect(page.locator('.bar')).not.toHaveClass(/\bink\b/)

  await page.setViewportSize({ width: 1440, height: 240 }) // shorter than the block itself
  await page.waitForTimeout(500)
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
  await expect(page.locator('.bar')).toHaveClass(/\bink\b/)
})
