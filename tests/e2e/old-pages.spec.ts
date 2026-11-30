import { expect, test } from '@playwright/test'

// The redesign replaces the home page only. These pages and files must keep working and looking as they did.
for (const path of ['/projects', '/skills'])
  test(`${path} looks as it did`, async ({ page }) => {
    await page.goto(path, { waitUntil: 'networkidle' })
    await expect(page).toHaveScreenshot(`${path.slice(1)}.png`, { animations: 'disabled', maxDiffPixelRatio: 0.002 })
  })

for (const path of ['/resume.pdf', '/sitemap.xml', '/robots.txt'])
  test(`${path} resolves`, async ({ request }) => {
    expect((await request.get(path)).status()).toBe(200)
  })
