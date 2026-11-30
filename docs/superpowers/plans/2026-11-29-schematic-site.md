# The Schematic: site build plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Replace the home page of riyanmaknojia.com with The Schematic prototype, built as a real Next.js site that reads fully without 3D.

**Architecture:** All text is server-rendered HTML with the prototype's markup and class names. The prototype's drawing math becomes a typed kit that emits 2D segments, and a three.js renderer (React Three Fiber) draws them on the graphics card. Lenis smooths the scroll, GSAP's ticker is the one frame loop, and ScrollTrigger reports progress and animates the cards. Everything 3D or animation-related loads after first paint.

**Tech stack:** Next.js 16.4.6, React 19.3.1, TypeScript, Tailwind CSS 4, @react-three/fiber 9.8.2, three 0.187.0, gsap 3.15.1, lenis 1.3.29, @playwright/test 1.65.1.

**Spec:** `design/prototypes/schematic.html`, `design/prototypes/schematic/*.js` and `SCENE_RULES.md` (the look, the motion and the copy), `PRODUCT.md` (facts and limits), `PROGRESS.md` (rulings).

## Check these before saying go

Changes from the stack as proposed:

1. **drei is dropped.** Labels stay real HTML and lines come from three's own add-ons, so nothing needs it.
2. **three.js draws, but the camera math stays the prototype's.** The look you approved carries over exactly and each stop ports almost line for line. Solid 3D objects later (the crew) would need a matching three.js camera added then.
3. **No glow is planned.** The drawing rules say "Nothing glows". Soft focus is the last task, so you can compare it with and without.
4. **Next.js is pinned to exactly 16.4.6.** It carries React 19.3, and React Three Fiber 9.8.2 accepts only versions below 19.4. A newer Next could break the 3D.

Decisions that are yours:

- **Branch.** Recommended: `revamp/2026-11-29`. A push to `main` updates the live site (assuming Vercel deploys from `main`), and a half-built page would go with it.
- **HerHope and NeuroCam** are on the current home page and not in The Schematic. The plan adds an "All projects" link to `/projects`, which has HerHope. NeuroCam is not on that page.
- **Off duty** shows five frames labelled "Placeholder". Before launch it needs your photos, or the stop should be hidden.

Not blocking the build, but needed before launch: HeadAI's one-line description, BSG's stack wording, your part in Ares and its link.

## Measured on a throwaway app (29 November 2026)

| What | Result |
|---|---|
| Next 16.4.6 with Fiber and three's wide lines | builds and draws with no JavaScript errors (one 404 for a missing file, and one deprecation warning from Fiber about `THREE.Clock`) |
| JavaScript at first load, framework only | 133.6 kB gzipped, leaving 16.4 kB of the 150 kB budget |
| Loaded after first paint | three + Fiber 241.9 kB, GSAP 26.8, ScrollTrigger 17.0, Lenis 6.0 |
| 4,800 segments rewritten every frame (M4 Pro) | 0.9 ms to update, 1.2 ms to submit |
| Frame rate | **not measured**: the Mac was at 10% battery and Chrome capped every page at 30 |

## Global constraints

- Versions exactly as in "Tech stack". No other new dependency.
- Initial JavaScript at most 150 kB gzipped. Nothing from three, Fiber, GSAP, Lenis or `lib/schematic/` except `content.ts` may be in it.
- Copy, class names, timings and geometry come from the prototype unchanged. Never invent a fact. Missing content is marked `TODO(content):`.
- URLs that keep resolving: `/`, `/projects`, `/skills`, `/resume.pdf`, `/sitemap.xml`, `/robots.txt`. `/projects` and `/skills` keep their current look.
- Colours: line `#eceae2`, background `#000000`. Accent and deep: purple `#a678ff` / `#2a0f5c`, red `#ff4b3e` / `#5c0f0b`, blue `#4f7dff` / `#0b1f63`. One at random per load. Colours reach the screen unconverted.
- Each stop plays over `length × 0.7` screens plus one. The card section is 4.4 screens (4.0 at 720px and below).
- Smooth scroll: Lenis `lerp: 0.128` (the prototype's 130 ms), wheel only. Touch, keys and reduced motion stay native.
- Phone means narrower than 720px.
- The kit and renderer reuse buffers every frame. This is a deliberate exception to the immutability rule: allocating each frame drops frames.
- Commit only on the revamp branch, one commit per task. Never push or deploy. If Riyan chooses `main`, commit nothing.
- `npm run lint` stays at the 5 existing warnings from `design/prototypes/kit.js` and no errors.

## Device tiers

| Tier | When | What the visitor gets |
|---|---|---|
| Full | WebGL2, motion allowed, 720px or wider | everything, pixel ratio up to 2, pointer effects, smooth wheel |
| Light | narrower than 720px, or touch | same drawings, pixel ratio up to 1.5, floor dots every 1.6 units instead of 0.8, no pointer effects, native touch scroll |
| Calm | reduced motion | no pinning, no smooth scroll, each drawing complete and still |
| Text | no WebGL2, no JavaScript, or the 3D fails to load | all text, steps as lists, cards face up, no canvas |

## Files

```
lib/schematic/content.ts                  all copy, links, stop lengths (server and client)
lib/schematic/kit.ts                      projection and drawing calls (pure, no DOM)
lib/schematic/renderer.ts                 three.js objects that receive the kit's output
lib/schematic/hub.ts                      the landing model
lib/schematic/wires.ts                    card-section wires and the joins between stops
lib/schematic/engine.ts                   scroll, cards, stops, one frame
lib/schematic/stops/{types,index}.ts      scene contract and ordered list
lib/schematic/stops/{carerelay,ares,bsg,headai,yolo,leading,offduty}.ts
app/components/schematic/{TopBar,AccentSwitch,Hero,Deck,Stop,Contact,CopyEmail,StageLoader,Stage}.tsx
app/{page,layout}.tsx  app/globals.css    modified
app/schematic.css                         the prototype's styles
app/projects/layout.tsx  app/skills/layout.tsx   keep the old look
app/components/BinaryBackground.tsx       deleted (only the old home page used it)
tests/unit/*.spec.ts  tests/e2e/*.spec.ts  tests/parity.mjs  playwright.config.ts
```

`ConnectionsNotebook`, `Footer`, `NavBar`, `SkillsExplorer` and `components/ui/shell.tsx` were already unused before this work. Leave them.

## Review focus

What the spec implies and a visitor is most likely to hit. Each has a test in the task named.

1. **WebGL missing, or the context lost while reading:** the text page, no errors (Tasks 5 and 9).
2. **The 3D code fails to download:** the page drops pinning and shows the text (Task 5).
3. **Reload or a shared link that lands mid-page:** the right stop is drawn with the right caption (Task 9).
4. **A phone rotated, or a window resized, mid-stop:** sections re-measure, nothing is stranded (Task 9).
5. **Keyboard use:** End and PageDown scroll, nav links move focus to the heading (Task 9).

---

### Task 1: Pin the old pages, upgrade, add the test runner

**Files:** Create `playwright.config.ts`, `tests/e2e/old-pages.spec.ts`. Modify `package.json`, `.gitignore`.

**Interfaces:** Produces scripts `npm test` (builds, serves on 4400, runs all) and `npm run test:unit` (`UNIT=1 playwright test --project=unit`, no server). Projects `unit` (`tests/unit`) and `e2e` (`tests/e2e`, `channel: 'chrome'`, 1440×900, GPU args `--use-angle=metal --enable-gpu --ignore-gpu-blocklist`).

- [ ] Create the branch if approved: `git switch -c revamp/2026-11-29`.
- [ ] `npm install -D @playwright/test@1.65.1`; write the config (`webServer` is `undefined` when `UNIT` is set). Ignore `test-results/` and `playwright-report/`.
- [ ] Write the test:

```ts
for (const path of ['/projects', '/skills'])
  test(`${path} looks as it did`, async ({ page }) => {
    await page.goto(path, { waitUntil: 'networkidle' })
    await expect(page).toHaveScreenshot(`${path.slice(1)}.png`, { animations: 'disabled', maxDiffPixelRatio: 0.002 })
  })
for (const path of ['/resume.pdf', '/sitemap.xml', '/robots.txt'])
  test(`${path} resolves`, async ({ request }) => expect((await request.get(path)).status()).toBe(200))
```

- [ ] Run it **before upgrading** to record the baselines (`npm test -- --update-snapshots`), then again: 5 pass.
- [ ] `npm install -E next@16.4.6 react@19.3.1 react-dom@19.3.1 && npm install -D -E eslint-config-next@16.4.6`.
- [ ] `npm test` and `npm run lint`: 5 pass, lint unchanged.
- [ ] Commit: `chore: add Playwright, upgrade Next to 16.4.6`.

### Task 2: The text page

This is the Text tier, complete and readable on its own.

**Files:** Create `lib/schematic/content.ts`, `app/schematic.css`, `app/components/schematic/{TopBar,AccentSwitch,Hero,Deck,Stop,Contact,CopyEmail}.tsx`, `app/projects/layout.tsx`, `app/skills/layout.tsx`, `tests/e2e/home-text.spec.ts`. Modify `app/page.tsx` (replaced), `app/layout.tsx`, `app/globals.css`. Delete `app/components/BinaryBackground.tsx`.

**Interfaces:** Produces
- `type StopId = 'carerelay'|'ares'|'bsg'|'headai'|'yolo'|'leading'|'offduty'`
- `interface StopCopy { id: StopId; name: string; length: number; lede: string; award?: string; meta: string; repo?: string; steps: string[]; legendLabel?: string; legend?: string[] }`
- `const STOPS: StopCopy[]` in that order, `const CARDS: { title: string; icon: string; items: string[] }[]`, `const SITE: { email, github, linkedin, resume: '/resume.pdf', projects: '/projects', roleLead, roleRest }`
- DOM: the prototype's ids and classes (`#top.hero`, `#skills.deck-sec`, `section.sys#<id>` holding `.sys-pin > .sys-text + ol.steps + ul.agents + ul.tags`, `#contact`, `.bar`, `.accents button[data-accent]`). Each `.sys` has `style="--len: <length>"`.
- Accent change (`AccentSwitch`, by click or keys 1 to 3): sets `html[data-accent]` and dispatches `new Event('accent')` on `window`.

- [ ] Write the failing test (`javaScriptEnabled: false`):

```ts
test('the whole page reads without JavaScript', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('h1')).toHaveText(/Riyan\s*Maknojia/)
  await expect(page.getByText('building across AI Agents, Full Stack and Architecting Solutions.')).toBeVisible()
  for (const s of STOPS) {
    await expect(page.getByRole('heading', { level: 2, name: s.name })).toBeVisible()
    for (const step of s.steps) await expect(page.locator(`#${s.id} .steps`)).toContainText(step)
  }
  await expect(page.locator('#mail')).toHaveText('riyanmak123@gmail.com')
  for (const href of ['/resume.pdf', '/projects', 'https://github.com/RiyanMak', 'https://www.linkedin.com/in/riyan-maknojia/'])
    expect(await page.locator(`a[href="${href}"]`).count()).toBeGreaterThan(0)
})
test('no sideways scroll on a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 }); await page.goto('/')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
})
```

- [ ] Run: fails (old home page).
- [ ] Move copy verbatim into `content.ts` from the prototype page and the seven stop files (`html` becomes the fields; `steps`, `legend`, `length` as they are). Add the "All projects" link beside Résumé in the contact block. Résumé links point to `/resume.pdf`.
- [ ] Build the components and `schematic.css` from the prototype's markup and CSS. Section heights use `calc(var(--vh, 100vh) * (var(--len) * 0.7 + 1))` under `html.live` only. The card backs SVG (`backSVG`) is built in the server component.
- [ ] Layout: `next/font/google` `Archivo` and `Martian_Mono`, both with `axes: ['wdth']`. `<html suppressHydrationWarning>` and this inline script in `<head>`:

```js
const d = document.documentElement
d.classList.add('js'); d.dataset.accent = ['purple', 'red', 'blue'][Math.random() * 3 | 0]
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && document.createElement('canvas').getContext('webgl2')) d.classList.add('live')
```

- [ ] Metadata `description` and Open Graph `description` become the role line verbatim.
- [ ] Move the old body styles (Geist Mono, `#C97B6E`, full height, no overflow) to a `.terminal-page` wrapper used by the two new layouts. Remove `scroll-behavior: smooth`.
- [ ] Run `npm test`: all pass, old pages unchanged. With JavaScript on, the sections are pinned but empty until Task 5 adds the stage. That is expected at this point.
- [ ] Commit: `feat: server-rendered Schematic page`.

### Task 3: The drawing kit

**Files:** Create `lib/schematic/kit.ts`, `tests/unit/kit.spec.ts`.

**Interfaces:** A typed port of the prototype's lines 269–412 and 584–603 (module state, no `window.Sch`):
- math: `clamp, lerp, seg, sm, eOut, eInOut, keyed, span, TAU, RAD, Y0`, `export let live: boolean`, `setLive(v)`
- view: `setViewport(w, h)`, `setCam(tx, ty, tz, az, el, dist, cx, cy)`, `setLight(lx, lz, lr2, lmin)`, `setTorch(mx, my | null)`, `project(x, y, z): {x, y, z} | null`
- drawing, signatures as in `SCENE_RULES.md`: `L, Ls, ring, box, chip, term, mkPath, P3, along, edge, pulse, glint`, plus `dot(x, y, z, a)` and `line2(x1, y1, x2, y2, alpha, col?, widthIndex?)`
- output: `flush(mul: number, sink: Sink)`, `discard()`
- `interface Sink { segment(x1, y1, x2, y2, widthIndex: number, dashed: boolean, accent: boolean, alpha: number): void; dot(x, y, size, alpha): void; glint(x, y, radius, alpha): void }`

- [ ] Write the failing test:

```ts
const rec = () => { const segs: unknown[][] = []; return { segs, sink: { segment: (...a: unknown[]) => segs.push(a), dot() {}, glint() {} } } }
test.beforeEach(() => { setViewport(1440, 900); setCam(0, 0, 0, 0, 0, 10, 500, 400); setLight(0, 0, 49, 0); discard() })
test('projects through the same pinhole as the prototype', () => {
  expect(project(0, 0, 0)).toMatchObject({ x: 500, y: 400, z: 10 })
  expect(project(1, 0, 0)!.x).toBeCloseTo(656.934, 2)
  expect(project(0, 1, 0)!.y).toBeCloseTo(243.066, 2)
})
test('a line reaches the sink with its width, and alpha scaled by the layer', () => {
  const { segs, sink } = rec(); L(0, 0, 0, 1, 0, 0, 1); flush(0.5, sink)
  expect(segs).toHaveLength(1)
  expect(segs[0].slice(4, 7)).toEqual([1, false, false])
  expect(segs[0][7] as number).toBeCloseTo((14 / 15) * 0.5, 5)
})
test('a line behind the camera draws nothing', () => { const { segs, sink } = rec(); L(0, 0, 11, 1, 0, 11, 1); flush(1, sink); expect(segs).toHaveLength(0) })
test('stage helpers', () => { expect(keyed(0.5, [[0, 0], [1, 10]])).toBe(5); expect(span(0.5, 0.4, 0.6)).toBeCloseTo(0.5) })
```

- [ ] `npm run test:unit`: fails. Port the code. Run again: 4 pass.
- [ ] Commit: `feat: typed drawing kit`.

### Task 4: The three.js renderer

**Files:** Create `lib/schematic/renderer.ts`, `tests/unit/renderer.spec.ts`. Modify `package.json`.

**Interfaces:** Consumes `Sink`. Produces `SEGMENT_CAPACITY = 4096` and `createRenderer(): Renderer`, where `Renderer extends Sink` with `group: Group`, `background: Color`, `begin(line: Rgb, accent: Rgb)`, `end()`, `resize(w, h)`, `stats(): { segments: number; dropped: number }`, `batch(widthIndex, dashed): { positions: Float32Array; colors: Float32Array; count: number }`, `dispose()`. `Rgb = [number, number, number]`, 0–255.

- [ ] `npm install -E three@0.187.0 @react-three/fiber@9.8.2 gsap@3.15.1 lenis@1.3.29 && npm install -D -E @types/three@0.187.0`.
- [ ] Write the failing test:

```ts
test('a segment lands in its batch, coloured and dimmed', () => {
  const r = createRenderer(); r.begin([236, 234, 226], [166, 120, 255])
  r.segment(0, 0, 10, 0, 1, false, true, 0.5); r.end()
  expect(r.stats()).toEqual({ segments: 1, dropped: 0 })
  const b = r.batch(1, false)
  expect([...b.positions.slice(0, 6)]).toEqual([0, 0, 0, 10, 0, 0])
  expect(b.colors[0]).toBeCloseTo((166 / 255) * 0.5, 4)
})
test('a full batch drops the extra and says so', () => {
  const r = createRenderer(); r.begin([255, 255, 255], [255, 255, 255])
  for (let i = 0; i <= SEGMENT_CAPACITY; i++) r.segment(0, 0, 1, 1, 0, false, false, 1)
  expect(r.stats()).toEqual({ segments: SEGMENT_CAPACITY, dropped: 1 })
})
```

- [ ] Fails, then implement: 8 `LineSegments2` batches (widths `[0.8, 1.15, 1.7, 2.5]` × solid/dashed `[3, 5]`), preallocated interleaved buffers for positions, colours and dash distance (0 to length per segment); dots as an `InstancedMesh` of quads, glints as an `InstancedMesh` of circles. Additive blending with alpha folded into colour, `depthTest: false`, `frustumCulled: false`. Coordinates are CSS pixels, y down: `group.position = (-w/2, h/2)`, `group.scale.y = -1`, materials `DoubleSide`.
- [ ] `npm run test:unit`: passes. Commit: `feat: three.js line renderer`.

### Task 5: The stage, the frame loop and the landing model

**Files:** Create `app/components/schematic/{StageLoader,Stage}.tsx`, `lib/schematic/{engine,hub}.ts`, `tests/e2e/stage.spec.ts`. Modify `app/page.tsx`.

**Interfaces:** Produces
- `createEngine(r: Renderer, opts: { reduce: boolean; fine: boolean }): { frame(t: number): void; measure(): void; destroy(): void }`
- `window.__sch: { ready: boolean; stops: string[]; stopY(id, q): number; deckY(p): number; cards(): { x: number; y: number; flipped: boolean }[]; frameMs: number[] }` (`frameMs` keeps the last 240)

- [ ] Write failing tests: canvas exists and `__sch.ready`; `data-accent` is one of the three and 20 reloads give at least two; with `reducedMotion: 'reduce'` there is no `.live`; with `getContext` stubbed to return null for `webgl2` there is no canvas, `h1` and `#mail` are visible and no `pageerror`; with every script not in the initial HTML aborted, `.live` is removed and all seven `h2` are visible; gzipped sum of the initial HTML's scripts (skipping `noModule`) is at most `150 * 1024`.
- [ ] `StageLoader`: in an effect, only if WebGL2 exists, `import('./Stage')`; on failure remove `.live`.
- [ ] `Stage`: `<Canvas orthographic flat linear legacy frameloop="never" gl={{ antialias: true, alpha: false }} dpr={[1, phone ? 1.5 : 2]} aria-hidden>`, fixed behind `main`. One loop: `gsap.ticker.add(t => { lenis?.raf(t * 1000); engine.frame(t); advance(t) })`, `lagSmoothing(0)`; `lenis.on('scroll', ScrollTrigger.update)`. No Lenis when reduced motion or a coarse pointer.
- [ ] `engine.ts` and `hub.ts`: port the prototype's frame function for the background colour, landing exit, `drawHub`, hub labels and links, pointer torch and parallax. The canvas-text `dial()` becomes four HTML labels.
- [ ] `npm test`: all pass. Open `/` and compare the landing with the prototype by eye.
- [ ] Commit: `feat: WebGL stage and landing model`.

### Task 6: The card section

**Files:** Create `lib/schematic/wires.ts` (`deckWires`, `wireInto`, `spark`), `tests/e2e/deck.spec.ts`. Modify `engine.ts`.

**Interfaces:** Produces `deckWires(p, off, t, cards)`, `wireInto(sx, sy, bx, by, a, up)`, `spark(points, s, len?)`.

- [ ] Write failing tests: at `deckY(0)` every card is below the screen; at `deckY(1)` all four are `flipped`, in one row with increasing `x` at 1440×900, and two rows of two at 390×844; at `deckY(0.5)` the most common colour of a 40×40 patch at the left edge is `--deep` within 2 per channel (colour passes through unconverted).
- [ ] Animate with one GSAP timeline scrubbed by ScrollTrigger over the section. With `K = min(0.99, 2.8 * H / dLen)`: rise `0.12K–0.30K` (`power2.out`), fan `0.32K–0.47K`, spread `0.50K–0.64K`, card `i` flips from `(0.66 + 0.065i)K` for `0.09K` with a 26px lift and 5° tilt at mid-flip (`power2.inOut`). Positions, angles and the title zoom as in `deckAt` and the frame function. Re-create the timeline on `measure()`.
- [ ] Port the wires, reading card positions with `gsap.getProperty`.
- [ ] `npm test`: pass. Commit: `feat: card section`.

### Task 7: Stop runtime and CareRelay

CareRelay is the reference the other six imitate.

**Files:** Create `lib/schematic/stops/{types,index,carerelay}.ts`, `tests/unit/stops.spec.ts`, `tests/e2e/stops.spec.ts`. Modify `engine.ts`, `wires.ts` (`joins`).

**Interfaces:** Produces
- `interface Tag { t: string; at: [number, number, number]; id?: string; note?: string; wire?: boolean; ax?: string; ay?: string; from?: number }`
- `interface SceneDef { id: StopId; stepAt: number[]; legendAt: number[]; tags: Tag[]; floor: [number, number, number, number]; entry: Vec3; exit: Vec3; warm?: number; camera(q, phone): { x, z, az, el, dist, y?, cx?, cy?, lx?, lz?, lr2? }; draw(q, t): Record<string, number> }`
- `const SCENES: SceneDef[]`
- A stop module is `export default { ... } satisfies SceneDef`. It imports drawing calls from `../kit` where the prototype destructures `Sch`. Text lives in `content.ts`; `legend`'s positions become `legendAt`.

- [ ] Write the failing unit test, over every scene in `SCENES`: `stepAt.length === steps.length - 1`; `legendAt.length === (legend?.length ?? 0)`; at 1440×900 and 390×844, for `q` in `[0, 0.25, 0.5, 0.75, 1]`, `draw` returns an object, every number reaching the sink is finite, and no width and dash batch exceeds `SEGMENT_CAPACITY` for one frame.
- [ ] Write the failing e2e test: at `stopY('carerelay', 0.5)` the `.on` caption is "It fans out again. Wellness covers the wait, Next Steps looks for specialists." and `__sch.stops` includes `carerelay`.
- [ ] Port `mountStop`, `stopDom`, `drawStop`, `joins`, `warm` and the contact bar's ink state. A scene that throws is switched off, buffers discarded, the rest keeps drawing.
- [ ] `npm test`: pass. Commit: `feat: stop runtime and CareRelay`.

### Task 8: The other six stops (parallel)

**Files:** One each: `lib/schematic/stops/{ares,bsg,headai,yolo,leading,offduty}.ts`. The main session alone edits `stops/index.ts`.

**Interfaces:** Consumes `SceneDef`, `kit`.

- [ ] One subagent per file, on the current branch, shared files frozen. Brief: port `design/prototypes/schematic/<id>.js` to the contract in `types.ts`, imitating `carerelay.ts`; change no geometry, timing or copy; run `npx tsc --noEmit` and lint on that file only.
- [ ] Add the six to `SCENES` in order. `npm run test:unit`: all seven pass.
- [ ] Add e2e: `__sch.stops` equals the seven ids in order, no console errors across a full scroll.
- [ ] `npm test`, `npm run lint`. Commit: `feat: remaining six stops`.

### Task 9: Resilience and access

**Files:** Create `tests/e2e/resilience.spec.ts`. Modify `engine.ts`, `Stage.tsx`.

- [ ] Write failing tests:
  - losing the context (`WEBGL_lose_context`) removes `.live`, the text stays visible, no `pageerror`
  - scroll to `stopY('bsg', 0.5)`, reload: the `bsg` caption for that position is `.on`
  - at that position resize 1440×900 to 390×844: a `bsg` caption is still `.on`, no sideways scroll
  - PageDown increases `scrollY` and End brings `#contact` into view; clicking "Contact" focuses `#contact-h` within 2 s; the hub's "Ares" link lands in `#ares`
  - reduced motion: no `.sys-pin` is sticky and the canvas still draws
  - after a full scroll, the 95th percentile of `__sch.frameMs` is under 6 ms
- [ ] Implement: context-lost handler unmounts the stage and removes `.live`; re-measure when the width changes or the height changes by more than 90px, then `ScrollTrigger.refresh()`; anchor clicks scroll with Lenis to `stop.top + stop.len * 0.03` and focus the heading.
- [ ] `npm test`: pass. Commit: `fix: fallbacks, resize, reload and keyboard`.

### Task 10: Verify and report

**Files:** Create `tests/parity.mjs`. Modify `PROGRESS.md`, `PRODUCT.md`.

- [ ] `parity.mjs <outDir>`: for the landing, cards, and each stop at `q` 0.5 and 1, put the prototype (served by the tools server) and the build side by side. Look at every pair, desktop and phone, and fix differences.
- [ ] **On mains power**, record the scrolling frame rate on desktop, and on a 120 Hz screen if one is available. Record Lighthouse mobile (targets: performance at least 80, accessibility at least 95) and initial and lazy JavaScript.
- [ ] Check Safari and Firefox by hand, or say they were not checked.
- [ ] One code review of the whole branch by a fresh reviewer; fix what it confirms.
- [ ] Update `PROGRESS.md` and `PRODUCT.md`, listing every `TODO(content):`.
- [ ] Commit: `docs: record build results`.

### Task 11: Soft focus on far and near points

Judged by eye against the version without it.

**Files:** Modify `kit.ts`, `renderer.ts`, `tests/unit/kit.spec.ts`.

**Interfaces:** `Sink.dot` gains `blur: number` (0–1) = `clamp(Math.abs(1 - focus / z) * 1.6)`.

- [ ] Failing test: a dot at the focus distance has `blur` 0; one at twice the distance has `blur` above 0.
- [ ] Implement: a blurred dot grows up to 3× and fades in proportion, with a soft edge in its shader. `?flat=1` turns it off.
- [ ] Take paired screenshots for Riyan. Keep it only if Riyan says so. Commit: `feat: soft focus on points`.

---

## Decisions made while building

Copied from the build ledger. Each says what was decided, why, and what it costs if wrong. "T3" means Task 3.

- Ruling: branch is `revamp`, not `revamp/2026-11-29` — Riyan named it — none.
- Ruling: keep the plan's "All projects" link although HerHope is deferred — without it /projects has no way in from the home page — one line to delete.
- Ruling: kit also exports glint2(x,y,r), light(x,z), far(), torch (read-only) — needed for a faithful port — none.
- Ruling: kit setTorch is setTorch(mx: number|null, my?: number) — plan's notation was ambiguous — none.
- Ruling: deckWires(p, off, t, geometry, next) — same behaviour, complete inputs — none.
- Ruling: do it in T5 (hub) and T7 (stops) — plan's own constraint — none.
- Task 2: Ruling: name and role line rise with a CSS animation at first paint instead of waiting for `.ready` — the prototype hid the name until its script ran, which the real site would delay by ~290 kB — if wrong, the intro timing differs slightly.
- Task 2: Ruling: added aria-label to the top-left mark (it had no accessible name on phones); hid .fig, #copy and .accents where they cannot work — cheap, no visual change when JS runs.
- Task 2: Ruling: no @theme tokens added to Tailwind; the plan did not call for them and nothing uses them — the proposal mentioned them.
- Task 2: Note: home-text test was not watched failing before implementation; verified afterwards by removing STOPS.map (it failed), then restored.
- Task 2: Finding (pre-existing, not fixed): /projects holds 1215px in a 900px window and cannot scroll; no favicon (404 on /favicon.ico).
- Task 5: Ruling: window.__sch type lives in global.d.ts — next build type-checks tests, which reference it before the engine exists — none.
- Task 5: Ruling: hub labels are server-rendered links (the prototype injected them by script); hidden until the model is drawn — avoids invisible focus targets — none.
- Task 5: Ruling: added lib/schematic/dom.ts (place, $, docTop) shared by stage modules — not in the plan's file list — none.
- Task 5: Note: Stage already re-measures on canvas size change; Task 9 adds the 90px threshold and its test.
- Task 6: Ruling: renderer rewritten as one instanced quad shader with normal blending (plan: 8 additive LineSegments2 batches) — additive blending washed the accent to near white where sparks crossed wires; needs per-primitive alpha that LineMaterial lacks — Sink unchanged; CAPACITY/primitive() replace SEGMENT_CAPACITY/batch(); T7 capacity check is per frame; T11 adds its blur to this shader.
- Task 6: Ruling: card timeline in lib/schematic/cards.ts rather than engine.ts — file size — none.
- Task 6: Note: deep-colour test passed before this task (behaviour shipped in T5); proved it can fail by removing linear/legacy from the canvas (got 162,69,59 vs 92,15,11).
- Task 7: Ruling: kit.flush joins collinear overlapping segments per bucket — the canvas painted a bucket as one path; without it shared wire trunks looked bolder — a few ms of CPU if wrong.
- Task 7: Ruling: stop runtime in lib/schematic/stop-runtime.ts (plan: engine.ts) — file size — none.
- Task 7: Ruling: ink-bar test uses a 240px window — on normal windows the 78vh contact block never reaches the bar, same as the prototype; the plan assumed it would — none.
- Task 7: Note: "a broken scene is switched off" is implemented but has no test (it would need a test-only hook).
- Task 8: Ruling: stop unit test requires >20 primitives only for q>0 — Leading draws nothing until q=0.05, as the prototype does.
- Task 8: Ruling: label avoid-boxes subtract the reveal transform — measuring mid-reveal made label visibility depend on timing; differs from the prototype in one place (YOLO "Question" label now shows; 11px clear of text).
- Task 10: Ruling: kept a short fade-free rise on the role line and added failIfMajorPerformanceCaveat after Lighthouse showed LCP 4.1 s — forced software rendering still scores 68 (Chrome accepts the probe); detecting software renderers by name left to Riyan.
- Final: fixed fallback loses the reader's place — "stays on the section" and "shared link ... fails to download" RED→GREEN, suite 57/57
- Final: fixed phone toolbar reload lands on wrong caption — "browser toolbar ... reloads to the same caption" RED→GREEN, suite 57/57
- Final: fixed faded landing links stay in tab order — "leave the tab order" RED→GREEN, suite 57/57
- Final: fixed (re-graded from minor: leaves pinned empty sections) refused context keeps pinned layout — "refused after the layout was pinned" RED→GREEN, suite 57/57
- Final: minor (deferred): in-page links never update the URL, so Back leaves the site
- Final: minor (deferred): captions hidden while the 3D downloads
- Final: minor (deferred): tablets get the desktop tier (plan said touch gets the lighter one)
- Final: minor (deferred): --vh stays set after fallback, so text-page hero ignores rotation
- Final: Ruling: no re-creation of the 3D after a lost context returns — the spec falls back to text — the visitor must reload.
- Final: Ruling: errors in hub/deck/join drawing are not isolated like stops — no input found that triggers one — if one did, the canvas would stop updating while text stays.
- Final: Ruling: 90px toolbar threshold, sync WebGL probe in <head>, and Lenis mid-glide on resize stand as in the prototype/plan — cosmetic or theoretical.
- Final: Ruling: no deep-colour panel behind cards when JS runs without WebGL — cosmetic.
- Task 11: not started — optional and judged by Riyan; offered.
