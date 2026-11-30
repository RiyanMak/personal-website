// Puts the approved prototype and the built site side by side at the same scroll positions, for judging by eye.
//   node tests/parity.mjs <outDir> [positions] [--phone]
// Needs both running: the prototype from design/prototypes/tools-schematic.tar.gz on 4310, the site on 4400
// (override with PROTO= and SITE=). `positions` is a comma list such as landing,cards,carerelay:0.5
import { mkdirSync, readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

const PROTO = process.env.PROTO ?? 'http://localhost:4310/schematic.html'
const SITE = process.env.SITE ?? 'http://localhost:4400/'
const STOPS = ['carerelay', 'ares', 'bsg', 'headai', 'yolo', 'leading', 'offduty']
const args = process.argv.slice(2).filter(a => a !== '--phone')
const phone = process.argv.includes('--phone')
const [outDir, list] = args
const all = ['landing', 'dive', 'cards', ...STOPS.flatMap(s => [`${s}:0.5`, `${s}:1`]), 'contact']
const positions = list ? list.split(',') : all
mkdirSync(outDir, { recursive: true })

const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const viewport = phone ? { width: 390, height: 844 } : { width: 1440, height: 900 }
const errors = []

async function open(url) {
  const context = await browser.newContext({ viewport, hasTouch: phone, isMobile: phone })
  const page = await context.newPage()
  await page.addInitScript(() => { Math.random = () => 0 }) // both pages load their first accent, purple
  page.on('pageerror', e => errors.push(`${url} ${e}`))
  await page.goto(url, { waitUntil: 'networkidle' })
  await page.waitForFunction(() => window.__sch?.ready, null, { timeout: 15000 })
  await page.waitForTimeout(2800)
  return page
}

const target = (page, name) => page.evaluate(n => {
  const H = innerHeight
  if (n === 'landing') return 0
  if (n === 'dive') return H * 1.4
  if (n === 'cards') return window.__sch.deckY(0.9)
  if (n.startsWith('deck:')) return window.__sch.deckY(Number(n.slice(5)))
  if (n === 'contact') return document.documentElement.scrollHeight
  const [id, q] = n.split(':')
  return window.__sch.stopY(id, Number(q))
}, name)

const pages = [await open(PROTO), await open(SITE)]
const composer = await browser.newPage({ viewport: { width: 1460, height: 900 } })
const width = phone ? 390 : 720

for (const name of positions) {
  const shots = []
  for (const page of pages) {
    const y = await target(page, name)
    if (y < 0) break
    await page.evaluate(to => scrollTo(0, to), y)
    await page.waitForTimeout(1300)
    const file = `${outDir}/part.png`
    await page.screenshot({ path: file })
    shots.push(readFileSync(file).toString('base64'))
  }
  if (shots.length < 2) { console.log('skipped', name); continue }
  await composer.setContent(`<body style="margin:0;background:#777;display:flex;gap:8px;width:${width * 2 + 8}px">${shots
    .map((data, i) => `<figure style="margin:0;position:relative"><img width="${width}" src="data:image/png;base64,${data}"><figcaption style="position:absolute;left:0;bottom:0;background:#fff;color:#000;font:12px monospace;padding:2px 6px">${i ? 'SITE' : 'PROTOTYPE'} ${name}</figcaption></figure>`)
    .join('')}</body>`)
  const size = { width: width * 2 + 8, height: Math.round((width * viewport.height) / viewport.width) }
  await composer.screenshot({ path: `${outDir}/${phone ? 'phone-' : ''}${name.replace(':', '-')}.png`, clip: { x: 0, y: 0, ...size } })
  console.log('wrote', name)
}

console.log(errors.length ? errors.join('\n') : 'no page errors')
await browser.close()
