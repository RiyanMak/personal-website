import { expect, test } from '@playwright/test'
import { patchColours, stageReady, watchErrors } from './helpers'

// The middle of the landing model, where its seven spokes meet.
const CORE = { x: 892, y: 544 }
const around = { x: CORE.x - 25, y: CORE.y - 25, width: 50, height: 50 }

test('nothing that is drawn reaches the pointer, and it comes back when the pointer leaves', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/')
  await stageReady(page)
  await page.waitForTimeout(2800)
  expect((await patchColours(page, around)).length, 'lines cross this spot to begin with').toBeGreaterThan(3)
  await page.mouse.move(CORE.x, CORE.y)
  await page.waitForTimeout(900)
  expect(await patchColours(page, around)).toEqual([[0, 0, 0]])
  await page.mouse.move(40, 300)
  await page.waitForTimeout(900)
  expect((await patchColours(page, around)).length).toBeGreaterThan(3)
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
