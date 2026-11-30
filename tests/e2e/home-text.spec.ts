import { expect, test } from '@playwright/test'
import { STOPS } from '../../lib/schematic/content'

// The Text tier: everything must read with no JavaScript, and so with no 3D.
test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('the whole page reads', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('h1')).toHaveText(/Riyan\s*Maknojia/)
    await expect(page.getByText('CS student at UT Dallas,')).toBeVisible()
    await expect(page.getByText('building across AI Agents, Full Stack and Architecting Solutions.')).toBeVisible()
    await expect(page.locator('.face')).toHaveCount(4)
    for (const stop of STOPS) {
      await expect(page.locator(`#${stop.id} h2`)).toHaveText(stop.name)
      await expect(page.locator(`#${stop.id} h2`)).toBeVisible()
      for (const step of stop.steps) await expect(page.locator(`#${stop.id} .steps`)).toContainText(step)
    }
    await expect(page.locator('#mail')).toHaveText('riyanmak123@gmail.com')
    for (const href of ['/resume.pdf', '/projects', 'https://github.com/RiyanMak', 'https://www.linkedin.com/in/riyan-maknojia/'])
      expect(await page.locator(`a[href="${href}"]`).count(), href).toBeGreaterThan(0)
  })

  test('there is no sideways scroll on a small phone', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 740 })
    await page.goto('/')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  })
})

test('each load picks one of the three accents, and the switch changes it', async ({ page }) => {
  const seen = new Set<string>()
  for (let i = 0; i < 20; i++) {
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    seen.add(await page.evaluate(() => document.documentElement.dataset.accent ?? 'none'))
  }
  for (const accent of seen) expect(['purple', 'red', 'blue']).toContain(accent)
  expect(seen.size).toBeGreaterThan(1)

  await page.goto('/', { waitUntil: 'networkidle' })
  await page.keyboard.press('3')
  await expect(page.locator('html')).toHaveAttribute('data-accent', 'blue')
  await page.getByRole('button', { name: 'Red' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-accent', 'red')
  await expect(page.getByRole('button', { name: 'Red' })).toHaveAttribute('aria-pressed', 'true')
})
