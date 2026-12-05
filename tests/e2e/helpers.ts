import { test as base, type Page } from '@playwright/test'

export { expect } from '@playwright/test'
/** Every spec but the entrance's own arrives as a returning visitor, who is not shown the entrance again. */
export const test = base.extend({
  page: async ({ page }, run) => {
    await page.addInitScript(() => { try { sessionStorage.setItem('sch-entrance', 'seen') } catch { /* a blank frame has no storage */ } })
    await run(page)
  },
})

/** Page and console errors. The site has no favicon, so that one 404 is not counted. */
export function watchErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(String(error)))
  page.on('console', message => {
    if (message.type() === 'error' && !message.location().url.endsWith('/favicon.ico')) errors.push(message.text())
  })
  return errors
}

export const stageReady = (page: Page) => page.waitForFunction(() => window.__sch?.ready === true, null, { timeout: 15_000 })

/** The colours in a patch of the screen, most common first, as [r, g, b]. */
export const patchColours = async (page: Page, clip: { x: number; y: number; width: number; height: number }) =>
  (await patchCounts(page, clip)).map(([rgb]) => rgb)

/** The colours in a patch of the screen with how many pixels have each, most common first, as [[r, g, b], count]. */
export async function patchCounts(page: Page, clip: { x: number; y: number; width: number; height: number }) {
  const png = (await page.screenshot({ clip })).toString('base64')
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
    const counts = new Map<string, number>()
    for (let i = 0; i < pixels.length; i += 4) {
      const key = `${pixels[i]},${pixels[i + 1]},${pixels[i + 2]}`
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    return [...counts].sort((a, b) => b[1] - a[1]).map(([key, n]): [number[], number] => [key.split(',').map(Number), n])
  }, png)
}
