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

test('each load picks one of the three accents at random, and nothing on the page changes it', async ({ page }) => {
  const seen = new Set<string>()
  for (let i = 0; i < 20; i++) {
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    seen.add(await page.evaluate(() => document.documentElement.dataset.accent ?? 'none'))
  }
  for (const accent of seen) expect(['purple', 'red', 'blue']).toContain(accent)
  expect(seen.size).toBeGreaterThan(1)

  await page.goto('/', { waitUntil: 'networkidle' })
  const loaded = await page.evaluate(() => document.documentElement.dataset.accent)
  await expect(page.getByRole('group', { name: 'Accent colour' })).toHaveCount(0)
  for (const key of ['1', '2', '3']) await page.keyboard.press(key)
  expect(await page.evaluate(() => document.documentElement.dataset.accent)).toBe(loaded)
})

test('every accent stays readable where text sits on it', async ({ page }) => {
  await page.goto('/')
  for (const accent of ['purple', 'red', 'blue']) {
    const ratios = await page.evaluate(name => {
      document.documentElement.dataset.accent = name
      const css = getComputedStyle(document.documentElement)
      const luminance = (hex: string) => {
        const n = parseInt(hex.trim().slice(1), 16)
        const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
        return 0.2126 * r + 0.7152 * g + 0.0722 * b
      }
      const contrast = (a: string, b: string) => {
        const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y)
        return (high + 0.05) / (low + 0.05)
      }
      const read = (token: string) => css.getPropertyValue(token)
      return {
        'accent on black': contrast(read('--accent'), read('--bg')),
        'ink on accent': contrast(read('--ink'), read('--accent')),
        'line on deep': contrast(read('--line'), read('--deep')),
      }
    }, accent)
    for (const [pair, ratio] of Object.entries(ratios)) expect(ratio, `${accent}: ${pair}`).toBeGreaterThanOrEqual(4.5)
  }
})
