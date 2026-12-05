// Preview only. Opens the built page, scrolls each concept through its key moments, and fails on a console error, a
// wrong scroll position or a frame with no drawing in it. Screenshots go in <out>/shots for looking over, and it
// prints how many frames a second the page holds while it plays itself.
//   node check.mjs <out>     the folder that holds the built index.html and app.js
import { mkdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

const out = resolve(process.argv[2] ?? '.')
const url = film => `${pathToFileURL(join(out, 'index.html'))}#${film}`
const MOMENTS = {
  through: [0, 0.14, 0.3, 0.46, 0.53, 0.63, 0.71, 0.82, 0.95],
  carve: [0.03, 0.3, 0.6, 0.95],
  charge: [0.02, 0.3, 0.7, 0.84, 0.93, 1],
}
const PASSES = [
  { name: 'desk', viewport: { width: 1440, height: 900 }, scale: 1 },
  { name: 'phone', viewport: { width: 390, height: 844 }, scale: 2 },
  { name: 'calm', viewport: { width: 1440, height: 900 }, scale: 1, reducedMotion: 'reduce', only: ['through'] },
]

mkdirSync(join(out, 'shots'), { recursive: true })
// the same browser and graphics settings as the site's own tests (playwright.config.ts)
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const problems = []
// the site's email lives in a module this page imports from; it stays out only while nothing here uses it
if (/[\w.+-]+@[\w-]+\.[a-z]{2,}/i.test(readFileSync(join(out, 'app.js'), 'utf8'))) problems.push('app.js holds an email address, and a preview must not publish one')
const watch = (page, name) => {
  page.on('console', message => { if (message.type() === 'error') problems.push(`${name}: ${message.text()}`) })
  page.on('pageerror', error => problems.push(`${name}: ${error.message}`))
}
const open = async (page, film) => {
  await page.goto('about:blank')
  await page.goto(url(film))
  await page.waitForFunction(() => typeof window.__hp === 'function')
}

for (const { name, viewport, scale, reducedMotion, only } of PASSES) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: scale, reducedMotion })
  watch(page, name)
  for (const [film, moments] of Object.entries(MOMENTS)) {
    if (only && !only.includes(film)) continue
    await open(page, film)
    for (const p of moments) {
      await page.evaluate(to => scrollTo(0, to * (document.documentElement.scrollHeight - innerHeight)), p)
      if (film === 'carve') { // drag the cursor through the words, so there is a cut to see
        await page.mouse.move(viewport.width * 0.25, viewport.height * 0.35)
        await page.mouse.move(viewport.width * 0.7, viewport.height * 0.6, { steps: 24 })
      }
      await page.waitForTimeout(700)
      const state = await page.evaluate(() => window.__hp())
      const at = `${name} ${film} at ${p}`
      if (state.film !== film) problems.push(`${at}: the page is showing ${state.film}`)
      if (Math.abs(state.p - p) > 0.02) problems.push(`${at}: scrolled to ${state.p.toFixed(3)}`)
      if (state.lines === 0) problems.push(`${at}: no lines were drawn`)
      await page.screenshot({ path: join(out, 'shots', `${name}-${film}-${String(Math.round(p * 100)).padStart(3, '0')}.png`) })
    }
  }
  if (name === 'desk') { // the page in its other two colours, at the moment each concept turns on
    for (const [tone, film, p] of [['red', 'through', 0.63], ['blue', 'charge', 0.93]]) {
      await open(page, film)
      await page.click(`.tones [value="${tone}"]`)
      await page.evaluate(to => scrollTo(0, to * (document.documentElement.scrollHeight - innerHeight)), p)
      await page.waitForTimeout(700)
      await page.screenshot({ path: join(out, 'shots', `${name}-${film}-${tone}.png`) })
    }
  }
  await page.close()
}

// frames a second at the size of a laptop's screen, while the first concept plays itself through the bends
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })
watch(page, 'speed')
await open(page, 'through')
await page.click('#play')
await page.waitForTimeout(3000)
const from = await page.evaluate(() => window.__hp().frames)
await page.waitForTimeout(4000)
const to = await page.evaluate(() => window.__hp())
console.log(`speed: ${((to.frames - from) / 4).toFixed(1)} frames a second at 2880 by 1800, reaching ${to.p.toFixed(2)} of Through`)
await browser.close()

if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
console.log('ok: every moment drew, with no console errors')
