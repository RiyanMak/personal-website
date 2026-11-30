import { expect, test } from '@playwright/test'
import { patchColours, stageReady, watchErrors } from './helpers'

// The middle of the landing model, where its seven spokes meet.
const CORE = { x: 892, y: 544 }
const around = { x: CORE.x - 25, y: CORE.y - 25, width: 50, height: 50 }

const lightPixels = async (page: Parameters<typeof patchColours>[0]) => (await patchColours(page, around)).filter(([r, g, b]) => r > 90 && g > 90 && b > 90).length

test('the cursor erases the lines under it, and they come back when it leaves', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/')
  await stageReady(page)
  await page.waitForTimeout(2800)
  expect(await lightPixels(page), 'lines cross this spot to begin with').toBeGreaterThan(0)
  await page.mouse.move(CORE.x, CORE.y)
  await page.waitForTimeout(900)
  expect(await lightPixels(page)).toBe(0)
  await page.mouse.move(40, 300)
  await page.waitForTimeout(1600)
  expect(await lightPixels(page)).toBeGreaterThan(0)
  expect(errors).toEqual([])
})

test('with reduced motion the pointer pushes nothing', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await stageReady(page)
  await page.mouse.move(CORE.x, CORE.y)
  await page.waitForTimeout(900)
  expect((await patchColours(page, { x: 600, y: 480, width: 600, height: 200 })).length).toBeGreaterThan(3)
})
