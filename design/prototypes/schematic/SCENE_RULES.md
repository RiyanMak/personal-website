# Rules for one stop of "The Schematic"

Read this whole file before writing anything.

"The Schematic" is a prototype of Riyan Maknojia's portfolio. The page is one dark space in which Riyan's systems are drawn as fine line models in 3D. Scrolling moves one piece of work through each system. The page has a landing, a card section and seven stops. Stop 01 (CareRelay) is built. You are building one of the other six.

Riyan asked for a page that reads as technical: thin exact lines, points of light, small measured labels, real depth, true black. Cute characters come later, as a separate pass. Do not add any.

## Your deliverable

Exactly one file: `/Users/riyanmaknojia/projects/personal-website/design/prototypes/schematic/<id>.js`. It registers one scene with `Sch.scene({...})`. The page already loads it by that name.

## Hard rules

- Create and edit only your own file. Do not touch `schematic.html`, `carerelay.js`, this file, or anything else in the repo.
- No git commands. No installs. Do not start or stop servers. No network requests from your code.
- Use only the facts in your brief and in the sources it names. Never invent numbers, dates, names, outcomes or personal details. Where something is missing, either leave it out or show the word "Placeholder" on the page, and list it in your report.
- All text in your file is static strings you wrote. Never build HTML from outside data.
- No emoji. No new colours. No new fonts. No images.
- This repo has hooks that may block your first Write or Bash call and ask you to state a few facts first. State them in two lines and retry the same call. The user instruction to quote is: "you can start coding with subagents".

## Read first

1. `/Users/riyanmaknojia/projects/personal-website/design/prototypes/schematic/carerelay.js`: the reference stop. Imitate its structure and vocabulary. Do not copy its geometry.
2. Run the test (see "Testing") on `carerelay` and look at the sheet it writes. That is the look and the quality bar.
3. `/Users/riyanmaknojia/projects/personal-website/PRODUCT.md`: the facts about Riyan. It marks what is still open.
4. `/Users/riyanmaknojia/.claude/skills/impeccable/reference/craft-floor.md`: the craft floor for copy and layout.

## The contract

```js
(() => {
  const { Y0, P3, edge, pulse, chip, term, L, Ls, ring, box, span, keyed, live } = Sch
  Sch.scene({
    id: 'ares',              // must equal your file name
    length: 4.6,             // screens of scrolling while the stop is pinned. Between 3.5 and 5.5.
    html: `<h2>…</h2>…`,     // the text block. See "Copy".
    steps: ['…', '…'],       // one caption per stage, shown one at a time
    stepAt: [0.1, 0.3],      // the scroll position (0 to 1) where each next caption takes over. One fewer than steps.
    legend: [['Label', 0.3]],   // optional: small chips that light at that scroll position
    legendLabel: 'What the chips are',
    tags: [{ t: 'Label', at: [x, y, z], id: 'KEY' }],   // labels pinned in 3D
    floor: [x0, x1, z0, z1], // extent of the dot grid on the floor
    entry: [x, y, z],        // the top of your first node. The wire from the previous stop arrives here from above.
    exit: [x, 0, z],         // the floor under your last node. The wire to the next stop leaves from here.
    warm: 0,                 // optional, 0 to 0.6: how much of the page's deep colour comes back behind this stop
    camera: (q, phone) => ({ x, z, az, el, dist }),
    draw(q, t) { /* draw everything for scroll position q; return { KEY: 0..1 } to light labels */ },
  })
})()
```

- `q` runs from 0 to 1 while the stop is pinned. Everything you draw is a function of `q`, so scrolling back up plays it backwards.
- `t` is seconds since load. Use it only for a small idle beat, and only when `live` is true.
- The page calls `draw(1, 0)` for people who ask for reduced motion. At `q = 1` the model must be complete and at rest.
- `tags`: `id` links a label to the object `draw` returns, and the label brightens when its value is above 0. `note` adds a short accent-coloured suffix. `wire: true` styles a label for a wire in lower case. `ax` and `ay` move the anchor (defaults `'-50%'` and `'-100%'`, which centres the label above its point). `from` hides a label until that scroll position, for something that is drawn later. Give your first node's label `ax: '-100%', ay: '-50%'` and put it to the left of the node, because the incoming wire arrives from above.
- `camera` returns degrees and world units. Optional extras: `y` (default 0.45), `cx` and `cy` (where the target sits on screen, as fractions; defaults 0.53 and 0.58, or 0.5 and 0.6 on phones), `lx` and `lz` (centre of the light, default just right of the target), `lr2` (light radius squared, default 40).

## The space

- `x` runs along the flow, left to right. `z` separates lanes: positive is nearer the viewer. `y` is up. The floor is `y = 0`. Every node floats at `y = Y0` (0.75).
- One unit is about 100 px on a desktop at the reference distance. Keep a stop inside roughly `x` from -9 to 9 and `z` from -5 to 3.
- Reference camera: `az` from -30 to -22, `el: 24`, `dist: phone ? 23 : 14.5`. Negative `az` puts the camera to the left, so the flow runs from near-left to far-right. The camera should follow the work with `keyed(q, [[q, value], …])`, which pauses at each key.
- The page puts your text block top-left and the running caption bottom-right (at the bottom on phones). Your model therefore runs along the other diagonal. Labels that would land on text are hidden for you.

## The drawing kit (all on `Sch`)

| Call | What it draws |
|---|---|
| `L(ax, ay, az, bx, by, bz, alpha, col = 0, dash = 0, bold = 0)` | One straight line. `alpha` 0 to 1. `col` 0 is the line colour, 1 is the accent. `dash` 1 dashes it. `bold` 1 is one step thicker. |
| `Ls(…same…)` | A long line, cut up so the light falls off along it. Use it for anything longer than about 1.5 units that is not dashed. |
| `ring(cx, y, cz, r, alpha, col = 0, step = 1, frac = 1, bold = 0)` | A flat circle at height `y`. `step` sets smoothness: 1 for big rings, 4 for small, 8 for tiny. `frac` draws part of it. |
| `box(x0, y0, z0, x1, y1, z1, alpha, col, dash, bold)` | A wire box between two opposite corners. |
| `chip(x, z, alpha, on = 0, heat = 0)` | An agent or service: a square on a stem with pins. `on` 0 to 1 fills its accent mark as it finishes. `heat` 0 to 1 makes it throb while busy. |
| `term(x, z, alpha, on = 0)` | An input, an output or a person: a ring on a stem. |
| `P3([x, z], [x, z], …)` | A path at node height. A third value in a point lifts it to that height. Build paths once, outside `draw`. |
| `mkPath([[x, y, z], …])` | A path from full 3D points. |
| `edge(path, alpha, col = 0, dash = 0, bold = 0)` | Draws a path as a wire. |
| `pulse(path, s, tail = 0.12)` | A point of light with a tail at fraction `s` along a path. Draws nothing when `s` is 0 or 1. |
| `along(path, s)` | The `[x, y, z]` at fraction `s`. It reuses one array, so copy the values before calling it again. |
| `glint(x, y, z, size = 2.6)` | One accent dot. |

Helpers: `clamp(v, a = 0, b = 1)`, `lerp(a, b, k)`, `span(q, a, b)` (0 before `a`, 1 after `b`, linear between: use it for every stage), `seg`, `sm`, `eOut`, `eInOut`, `keyed`, `TAU`, `RAD`, `Y0`, `live`, and `arrow` (the SVG for a link).

There are only two colours. You cannot add one.

## Visual language

- Draw the real shape of the thing. Read the source named in your brief and draw what it describes: what runs side by side, what merges, what loops, where a person or a rule decides.
- Agents and services are chips. Inputs, outputs and people are rings. Anything else you build from lines, rings and boxes.
- Wires run square to each other in the plane of the nodes, like the reference. A side channel is dashed and flies over the rest.
- The accent is for work in motion and for things that have finished. Structure is always the line colour. A wire is about 0.62 alpha before work has passed along it and 1 after.
- One light follows the work, so parts far from the camera's target go dim on their own.
- Give the stop one moment a visitor would remember, built from the truth of the system. CareRelay's is the switch that only a person closes.
- Nothing bounces. Nothing glows. No particles that mean nothing.
- Keep it light: under about 1,200 line calls a frame.

## Copy

`html` holds, in this order:

- `<h2>Name</h2>`: exactly one.
- `<p class="lede">`: one sentence saying what it is, under about 90 characters.
- `<p class="award label">`: only when your brief gives a real result.
- `<p class="meta">`: one to three short sentences: who built it, what it runs on, any honest caveat.
- `<a class="go" href="…" target="_blank" rel="noopener">Open the repository ${Sch.arrow}</a>`: only when your brief gives a public link.

Captions in `steps` are plain sentences under about 90 characters that say what is happening on screen at that moment. Four to seven of them. Labels are one to three words.

Write plainly. Short sentences, active voice, no jargon the reader has to look up, no hype. Use "my part" only for something your brief says Riyan did.

## Testing

The test tools are in `design/prototypes/tools-schematic.tar.gz`. Whoever leads the work unpacks them into a scratch folder and starts the server from the repo root:

```
mkdir -p <scratch> && tar -xzf design/prototypes/tools-schematic.tar.gz -C <scratch>
node <scratch>/serve.mjs design/prototypes 4310
```

If you were handed this file as a helper agent, the server is already running and your brief names the scratch folder. Do not start or stop servers.

The page with only your stop mounted is at `http://localhost:4310/schematic.html?only=<id>`.

Run:

```
node <scratch>/test-stop.mjs <id> <scratch>/stops/<id>
```

It prints JSON (whether the stop mounted, console errors, sideways overflow, the caption showing at each position, frame rate) and writes two contact sheets into that folder: `<id>-desktop.jpg` and `<id>-phone.jpg`. Look at both with the Read tool. A stop listed as `!<id>` threw an error and was switched off: read the console messages.

Check on the sheets:

- Does the model read as the real system, stage by stage, with the caption matching what is lit?
- Does any label sit on another label, or any bright line run through the text block or the caption?
- Is the model inside the screen at every position, on desktop and on the phone?
- Is the stop complete and at rest at the last position?

Budget: build fully, look once, fix everything it shows in one batch, look once more to confirm, then stop. Two looks is the ceiling. Other agents are testing at the same time, so frame rates will be noisy: treat them as rough.

## Report back

Your final message, under 220 words:

- What the stop shows and its one memorable moment, in three bullets.
- Every fact you used and the file it came from.
- Anything you left out, marked as a placeholder, or were unsure about.
- The JSON from your last test run.
- Rough edges you know about, and any problem you hit in the page or the kit (do not fix those yourself).
