# Portfolio revamp: progress

Last updated: 5 December 2026: pull requests 6 and 7 are merged and live (the Hollow Purple ending, its slower opening, no matcha row, a cleanup); the previews of finished features are being removed on `remove-previews`.

To resume, open Claude Code in this repo and say: **"Read PROGRESS.md and continue from 'What to do next'."**

## The site (built on `revamp`)

The Schematic is the home page of the Next.js site. Riyan has merged `revamp` into `main` four times (the latest, pull request 4, at `39f9c51`), and Vercel serves `main` at riyanmaknojia.com. The photos, the globe's close-up, the flat colour, Archivo labels and the webring widget are all live.

**Look at it:** `git switch revamp && npm install && npm run build && npm start`, then open `http://localhost:3000`.

**Where the code is**

| Path | What it holds |
|---|---|
| `lib/schematic/content.ts` | Every word on the page, and each stop's length |
| `lib/schematic/kit.ts` | The camera maths and drawing calls |
| `lib/schematic/renderer.ts`, `eraser.ts` | One three.js shader that draws everything; the purple cursor |
| `lib/schematic/entrance.ts` | The first-visit entrance scene |
| `lib/schematic/awards.ts`, `linger.ts` | The Awards effect, on its own canvas; which eye is open |
| `lib/schematic/engine.ts`, `cards.ts`, `wires.ts`, `hub.ts`, `stop-runtime.ts` | Scroll, card section, wires, landing model, stops |
| `lib/schematic/stops/*.ts` | One file per stop |
| `app/components/schematic/` | The server-rendered sections, the canvas and its loader |

**Tests:** `npm test` builds and runs all 161 (117 until 30 November; the music added 11, the shop 23 and the avatar's reactions 9 and the 3D figure 1). Run it as `caffeinate -i npm test`: if the Mac sleeps mid-run, tests report timeouts of many minutes; a busy machine can also time one out, so rerun before believing it. Specs other than `entrance.spec.ts` import `test` from `tests/e2e/helpers.ts`, which marks the entrance as already seen. `npm run test:unit` runs the fast ones. `node tests/parity.mjs <dir> [positions] [--phone]` puts the prototype and the site side by side (start the prototype server first, see "Working on The Schematic").

**Measured on 29 and 30 November, local server, M4 Pro**

| What | Result |
|---|---|
| Frame rate scrolling the whole page, 120 Hz screen | 120 fps, 95th percentile 9.2 ms, no frame over 20 ms |
| JavaScript per frame | median 1.1 ms, 95th percentile 2.1 ms |
| JavaScript at first load, gzipped | 133.0 kB (budget 150). With the uncommitted music and shop on 1 December: 145.5 kB, so about 4.5 kB of room is left |
| Loaded after first paint | about 302 kB |
| Lighthouse mobile with a graphics card | performance 100, accessibility 100, best practices 96 (no favicon), SEO 100 |
| Lighthouse with software drawing forced | performance 68 (3.5 s blocked) |
| Largest paint | 0.9 s (was 4.1 s until the role line stopped fading in from invisible) |
| WebKit 27.2 and Firefox 159 | all seven stops run |

One early Lighthouse run scored 51 and could not be reproduced. **Not checked:** real Safari, a real phone, a deployed copy.

**Differences from the prototype, on purpose**

- The name and role line rise as soon as the page paints, not after the script loads.
- One shader draws everything, so sparks paint over wires as the prototype did.
- Phones draw fewer floor points. A few labels that now clear the text are shown (YOLO "Question").
- The contact block has an "All projects" link.
- A browser with no usable graphics card gets the text version.

**Known gaps, found by the branch review and left for Riyan to decide**

- A link such as "Contact" does not update the address, so Back leaves the site.
- On a slow connection, captions are hidden until the 3D has loaded.
- Tablets get the full desktop drawing. The plan said touch devices get the lighter one.
- After falling back to text, the top screen does not resize when a phone is rotated.
- A stop that crashes is switched off, but no test covers that.
- (Review, 30 November, not fixed) In Firefox, if one app script fails to load, the boot script usually misses the error and the cards stay off screen. Chrome and WebKit recover.
- (30 November, not checked) The card flip has not been seen on a real iPhone: look at the face-down stage there.
- Older, not from this work: `/projects` cannot scroll, so its last project is unreachable; the site has no favicon. (The five unused old components were deleted on 5 December.)

**Blur: removed, and still wanted another way.** Riyan, 30 November: "can you remove the blur you didnt implement it the way i wanted". What was removed (commit "revert: remove the depth of field and scroll haze") was depth of field plus a haze while scrolling. **Ask Riyan what the effect should look like before building anything**; do not infer it from the lusion notes again. The slight heading stretch with scroll speed was kept.

**Card section, second pass** (30 November). Riyan: "it has just text that comes up to the screen then disappears i dont like that its just too basic". lusion.co/about was captured frame by frame again and its behaviour brought over, drawn our way (`cards.ts`, `Deck.tsx`, `ribbon()` in `wires.ts`): a two-line heading with four glyph chips rides up while one back rises; the stack fans and spreads, each card at its own 3D angle, with a ribbon of strands swinging behind; they turn over left to right and settle flat; the held row floats; each face repeats its head upside down. lusion's cards do not react to the pointer, so ours do not either. **Cause of the "only text" view found on the way:** a local `next start` left running across rebuilds served 500 for a script, so the cards never moved from off screen. Restart the server after building; and if an app script fails to load, the pinned layout now switches itself off (`layout.tsx`, marked by `StageLoader`).

**Upright lines** (30 November, "see how the line is tilted"). Project cameras use `setCam(..., upright = true)`, a shifted lens, so every vertical in the world is vertical on screen. The landing and entrance keep the tilted camera. The wire between projects can still pass behind a caption.

## The current prototype: "The Schematic"

**Link: https://claude.ai/artifact/L39gZ3vFKAy9MoTGTXtsZB** (version 3, published 29 November 2026).

- **What it is:** the tenth prototype and the first one built for "technical first, cute second". One dark page in which Riyan's systems are drawn as fine line models in 3D. It has a landing, the card section, seven stops and a contact block, and is 38 screens long.
- **Who can see it:** Riyan set it to "anyone with the link". Every republish goes live at once to whoever has the link.
- **Riyan's verdict so far:** on the first three scenes (landing, cards, CareRelay), "This looks very good." Riyan has not yet seen the six stops added after that.
- **Where the files are:** `design/prototypes/schematic.html` and the folder `design/prototypes/schematic/`. The section "How The Schematic is built" below explains them.

**Preview of the unpushed work:** https://claude.ai/artifact/EfiqvsGXQhMu8zj1Eark99 (private, 30 November): the whole page with the globe and the Infinity pointer, bundled from the site's drawing code with the email hidden. The same link now has a switcher for pointer effects Riyan is choosing between (30 November: "bending space is good but do you have any other ideas?"): true Infinity (lights slow and never arrive), Blue, Red and Purple, Six Eyes, Unlimited Void, and the current bending. The experiment code and how to rebuild the preview are in `design/prototypes/infinity-lab/`; whichever Riyan picks gets built properly, with tests, in `lib/schematic/`. **Riyan picked Purple, toned down** ("can you lessen the effect"), and asked for an entrance on page load after Aizen's throne scene. Preview of both: https://claude.ai/artifact/Fu9AHmxH8ghKqbmn4YHHRY (private; `infinity-lab/throne.ts`). Riyan then said "Go ahead and implement this in the actual codebase": done, see "What to do next". The previews are earlier drafts and do not show the extra detail or the new globe journey. `design/prototypes/infinity-lab/` was deleted on 5 December; git history has it.

## Where we are

- **The ending, built 4 December on `entrances`, merged to `main` by Riyan as pull request 6 on 5 December, so it is live.** Riyan picked the second of the three Hollow Purple previews (https://claude.ai/artifact/1Ea3Wc1DWhaGAXHPY8bgU2): "I like number 2 lets make the animation our ending of the website". On 5 December Riyan asked for it to be pushed ("can you push the code for the hollow purple effect that I added last night"); tests, type check, lint and a production build passed first.
  - **What a visitor gets:** after "On repeat", a wall of the four card titles stays pinned for 3.5 screens over the contact block, which waits pinned underneath. Blue and Red circle the cursor and merge into Hollow Purple with a flash and its name; the cursor then cuts through the wall to the real contact block, its text and links, and a cut closes again after about 3 seconds. At the end the hole fills the screen and the page ends on the contact block. On a touch screen the hole sits mid-screen and scrolling does the cutting.
  - **Slower opening (5 December, merged in pull request 7):** Riyan found the cuts "scratchy" and was shown a clean edge, a window-only hole and a hole that opens by itself (https://claude.ai/artifact/J21MorgRRyMejCKvv1oTmq), then kept the look as it is: "I like the current one more than all of these you created", "yes just make the opening slower". The hole now starts to widen 60% of the way through the wall instead of 86% (`CARVE.end` in `carve.ts`), so the opening gets about 2.9 times the scroll and the carving stops there.
  - **Where the code is:** `lib/schematic/carve.ts` (the choreography, `shot()`, and one shader pass on its own canvas), `app/components/schematic/CarveStage.tsx` (loads it as the ending comes near; the fallback, the keyboard and the `#contact` link), the `.ending` wrapper in `app/page.tsx` and its rules in `app/schematic.css`, and `contactY()` in `lib/schematic/dom.ts`, which the top bar's ink switch and the Contact link now use. `lib/schematic/gl.ts` holds the WebGL helpers `awards.ts` and `carve.ts` share. The preview's source was `design/prototypes/hollow-purple/`, removed with the other finished previews (git history has it).
  - **Claude's calls, for Riyan to overrule:**
    - 3.5 screens long; the preview had 4.5.
    - The wall is the Deck's four card titles, as in the preview.
    - The glow at the cursor is bright as Purple is made and then dims, so a link under the cursor stays readable; the preview kept it bright.
    - With a mouse, clicks go through to the contact block once Purple is made (the hole is always under the cursor). Until a mouse move or a wheel has shown where the cursor is, and after any touch of a finger, the wall takes clicks and taps until it is fully open.
    - The Contact link, the End key, a link to `/#contact` and tabbing into the block all land on the fully open block.
    - Reduced motion, no WebGL, windows under 520 px tall (landscape phones) and a wall that cannot start keep the old plain ending.
    - The top bar turns to ink at the very end, where the block now fills the screen.
  - **Checked:** `npm test` passes, 179 tests (18 new: 3 unit tests of the choreography and 15 in the browser; two older browser tests updated for the new structure and the top bar). Carving holds 60 frames a second in Chrome at 1440 by 900. Screenshots on a desktop in all three colours and on a phone-sized touch screen. Firefox and WebKit (Safari's engine) run it with no errors; WebKit reaches the block's links with Option+Tab, as Safari does. The design detector found nothing on the new lines.
  - **The independent review** found nothing critical. Fixed after it, each with a test that failed first: a phone's toolbar going away left the wall short of the screen and the end never quite open, so taps never reached the block (the wall is now as tall as the screen at its largest and measures the page's real end each frame); the top bar's ink went stale when the page above changed height or the wall gave way; a finger on a touch-screen laptop could tap through the closed wall; a cursor resting since the top of the page was ignored. Also: the `#contact` jump happens only on a fresh visit, not a reload, and the wall gives way if the block stops fitting later.
  - **Not fixed:** the browser's find-in-page can highlight text that is under the closed wall.
  - **Not checked:** a real phone (the toolbar case was imitated by growing a desktop window 80 px), a real touch-screen laptop, a Windows or Android graphics card.
- **No matcha row (5 December, merged in pull request 7):** Riyan: "just remove the matcha". The three matcha photos under Off duty are off the page (`ROWS` in `content.ts`; the cleanup deletes their files), and the Matcha avatar's line there no longer promises photos (`lines.ts`). The Off duty text still names matcha among Riyan's interests. Riyan turned down a clickable globe with Matcha, Food, Friends and Memories for each city: "its fine no need for this" (preview https://claude.ai/artifact/QBMcBfiqw4vyfAQM9Y8Efs).
- **Previews removed (5 December, branch `remove-previews`):** Riyan: "can you remove the html files/artifacts that are not needed?", then chose to remove both the repo files and the claude.ai pages, and to keep the undecided ones. Deleted from the repo: `design/portfolio-directions.html` and, in `design/prototypes/`, `course.html`, `page.html`, `run.html`, `capsule-shop.html`, `capsule-shop-liquid.html`, `gojo-eyes.html`, `music-preview/`, `shop-glass/`, `avatar-reactions/` and `hollow-purple/`; the six code comments that named them now point to git history. Deleted from claude.ai by Claude: the Off duty globe, both Hollow Purple previews, Shop glass preview, Capsule Shop, Avatar reactions and both music previews. Riyan took the list of the other twelve to delete by hand (Six Eyes Studies, the entrance, background-and-font and globe previews, and the eight earlier concepts other than The Crew), so most preview links in this file no longer open. **Kept, still undecided:** Looks Familiar (`looks-familiar.html`), the throne-with-MacBook and throne render entrances (`throne-laptop/`), the Veil and "More entrances" previews (untracked `gojo-entrances/` and `veil-3d/`) and The Crew (`crew.html`, with `kit.css` and `kit.js`). Also kept: The Schematic, whose link is shared with anyone who has it and whose files the parity tool uses.
- **Cleanup (5 December, merged in pull request 7):** Riyan: "do a clean up duty of whats not need in the repo and any sort of refactoring that is also needed". Deleted, each checked unused by following the imports from every page, config and test: the five old components (`ConnectionsNotebook`, `Footer`, `NavBar`, `SkillsExplorer`, `components/ui/shell.tsx`), the old glass case (`Case.tsx`, all of `lib/vendor/`), the matcha photo files, `design/prototypes/infinity-lab/`, the five prototypes Riyan did not choose, the unused `.no-scrollbar` CSS, and the top-level `postcss` dependency (Tailwind and Next bring their own). Refactor: `awards.ts` uses `clamp` from `kit.ts` instead of its own copy. `.playwright-mcp/` is ignored by git. **Kept for Riyan to decide:** `app/projects/data.ts` and `app/skills/data.ts` (fuller write-ups that no page uses; `PRODUCT.md` asks which version is canonical), `public/yolo-research.jpg` and `public/research-presentation.jpg` (never used by the site, but public addresses something outside may link to), and the untracked prototypes `design/prototypes/gojo-entrances/` and `veil-3d/` (not in git, so deleting them could not be undone).
- **UTD webring (30 November, Riyan: "i want to be featured on the UTD webring"):** the widget is in the contact block (`Contact.tsx`, `SITE.webring`, `public/webring.svg`), merged as pull request 4 (`39f9c51`) and seen live. **The pull request to `ryanpolasky/utdring` is Riyan's, not Claude's** ("I already did this dont worry i only want you to write the code for personal portfolio"); no pull request or entry under Riyan's name was visible there on 30 November. The entry's website must be riyanmaknojia.com to match the widget. Their daily checker drops sites whose widget breaks.
- **Preview waiting for Riyan's pick (30 November):** friends suggested flip cards for the win photos and more easter eggs in the vein of Gojo's eyes and the Aizen opening. https://claude.ai/artifact/7VtufLf1taK3XVwvfTFQAV (private; `design/prototypes/looks-familiar.html`, which loads `photos/*.webp` mapped from `public/photos/` when published) has three card backs and four eggs, each popping "Looks familiar?". Nothing from it is in the site yet. Ares still lacks Riyan's own part.
- **Shop preview waiting for Riyan's verdict (1 December):** Riyan asked for a fun shop that sells nothing, picked two of five ideas ("go ahead and make an artifact for 1 and 2"): coins earned by exploring buy unlocks for the site itself (pick the colour, the pointer effects not chosen earlier, replay the entrance), and a capsule machine whose common pulls are Riyan's picks and rare pulls are those unlocks. https://claude.ai/artifact/4KftrCuT5E3wCX6e33Hr2f (private; `design/prototypes/capsule-shop.html`). Riyan then asked for avatars to buy, with a screenshot of Claude's pixel mascot: "at least 8 of them with very cool effects and make it look clean". Version 2 adds nine original pixel pets (Byte free, then Matcha, Onigiri, Boombox, Ember, Static, Blindfold, Cosmo, Prism), each animated on a 26 by 26 grid; the one worn sits in the corner and trots while scrolling. Riyan liked that and sent a screenshot of an extruded voxel sprite: "i want something 3d ish like this for all of them". Version 3 builds every avatar out of blocks with real depth (hand-written canvas renderer, no library): shaded sides, a floor shadow, a slow sway, turning to face a mouse pointer, one spin when put on, and effects at their own depth (Cosmo's moon orbits behind and in front). Riyan then asked for the separate avatar cards to go: "can you have glass container and these are in it seperated with that". Version 4 puts all nine in one glass display case with glass panes between the compartments (CSS only); the worn one's compartment glows in the page colour. Riyan: "yes make the glass case 3d too". Version 5 makes the case a real box out of CSS 3D planes (back glass, front sheet, walls, a pane between bays, a lit shelf under each avatar, name and button on the shelf's front edge) that tilts towards the pointer; the "Wearing now" panel is a one-bay case of the same kind. Riyan: "make the glass thicker". Version 6 gave every pane two outlined faces 10px apart; Riyan rejected that look: "I like it being thick and filled not the way it is right now". Version 7 makes each pane a solid slab, 14px thick (8px on phones): filled faces, a bright filled rim on the edge facing the viewer, no outlines, and more solid shelf fronts. Riyan then said "I dont like how square ish they are they should be normal not square" and, asked which part, chose all four: the case's sharp corners, the beam-like glass bars, the square bays and the cube-built avatars. Version 8: each bay is a tall rounded glass pod (walls are stacks of 12 rounded rings through the depth, since flat CSS planes cannot make a rounded wall), the label sits on the front glass, the avatar stands on a round glass coaster, and the avatars are drawn as smooth shapes (rounded outline, filled inside corners, pill eyes, balls for loose effects) swept through their depth instead of cubes. Riyan rejected two things in that: the pinch where four rounded pods met ("I only want the edges of the corner to be rounded") and the visible stacking lines in the glass. Version 9 is one case with only its four outer corners rounded and straight panes between the bays that cross cleanly; the glass is still a stack of 12 layers, but each has feathered edges so no lines show. Riyan then named a library to try: "LiquidGlass (WebGL) ... go ahead and use it and I will check it out on local host". That is `@ybouane/liquidglass` 1.0.3 (MIT, no dependencies of its own, loaded from jsDelivr; not installed in the site). It lives in a separate local-only copy, `design/prototypes/capsule-shop-liquid.html` (serve `design/prototypes` and open it; the artifact is unchanged at version 9). The library works in flat screen space and needs every layer as a direct child of one root, so that copy drops the CSS 3D tilt: each case is a backdrop, the avatar canvases, one refracting glass sheet carrying the labels, and four glass rods between the bays. Without the library it falls back to plain translucent panels. Riyan's verdict on that copy: "sure go ahead and build it I like it". **So the shop is now built into the site, on `revamp`, uncommitted (1 December); see "The shop" below.** The eight picks are placeholders until Riyan supplies them; prices, odds and where it sits on the site are Claude's guesses.
- **The shop, built 1 December and merged to `main` the same day.** Riyan looked at it on localhost and said "I like it push this to main"; Claude merged `revamp` into `main` and pushed, at that word, with the music work it is built on. Run it with `npm run build && npm start` and open `http://localhost:3000/shop`.
  - **How it is attached, as Riyan asked** ("i dont want the shop to be on the page it should be like a button to press and it will take you to my shop"): nothing of the shop is on the home page. The top bar has a "Shop" button in the music badge's style, with the coin count inside it. On a phone beside the music badge it is the word "Shop" in the accent colour, because the pill does not fit.
  - **What a visitor gets:** `/shop` (its own page, linked from the top bar as "Shop" with the coin count) with the nine avatars in LiquidGlass cases, the capsule machine, two unlocks and the shelf. Coins come from the home page, once a day each: reading a stop to its end (2 seconds inside it, then its last line; +2), opening both of the Awards eyes (+3), watching the entrance to the end (+3) and opening the music badge (+3, only offered when Last.fm answers). A visitor starts with 6.
  - **Where the code is:** `lib/shop/` (`catalog.ts` prices and lists, `state.ts` the rules as pure functions, `store.ts` the copy saved in localStorage under `shop-v1`, `avatars.ts` the drawings, `draw.ts` and `pets.ts` the canvas renderer and its one loop, `explore.ts` when a stop counts as read); `app/components/shop/` (`Shop.tsx` the page, `Avatars.tsx` the avatar tiles (the glass cases in `Case.tsx` until 5 December), `Machine.tsx`, `Pet.tsx`, plus `ShopLink.tsx`, `Earner.tsx` and `Companion.tsx`, which are the three things mounted on the home page); `app/shop/` (the route and `shop.css`; the home page's small share is the last block of `schematic.css`). The stage tells the shop what the visitor did through one event, `did()` in `lib/schematic/dom.ts`, called from `entrance.ts`, `awards.ts` and `NowPlaying.tsx`.
  - **The glass library (deleted on 5 December with `Case.tsx`, after the shop was rebuilt in 3D) was copied in, not installed:** `lib/vendor/liquidglass.js` was `@ybouane/liquidglass` 1.0.3 (MIT). Its npm package cannot be installed (it runs `patch-package` after install without depending on it, which would also fail on Vercel). The copy carries one fix, for a bug that made it fetch this site's fonts from the wrong address. `lib/vendor/README.md` has the details and how to update.
  - **Claude's calls, for Riyan to overrule:**
    - The shop is its own page, not a stop on the home page.
    - The avatar only follows a visitor onto the home page after they have opened the shop, so a first-time visitor's home page is unchanged apart from the "Shop" link.
    - Coins are paid quietly: the count in the bar ticks up, with no pop-up.
    - Tasks pay again each day, because one visit earns 29 coins at most and everything costs 48.
    - The five pointer effects from the preview (Blue, Red, Six Eyes, Infinity, Void) and the "try your pointer" drawing are left out: only Purple exists in the site, and each of the others would have to be built into the renderer.
    - "Pick the colour" goes against Riyan's earlier "i dont want to give an option to change the color" (30 November). It was in the preview Riyan picked, so it is built, but only for a visitor who buys it.
    - `/shop` is not in the sitemap.
  - **Live with placeholders:** the machine's eight picks are placeholders (`TODO(content)` in `catalog.ts`), and every capsule says so. Riyan was told before the merge and chose to push. The real picks are still needed.
  - **Not checked before it went live:** Safari, Firefox, a real phone, and the home page in red and blue with the avatar on it.
- **Shop preview waiting for Riyan’s verdict (1 December):** Riyan sent a frosted liquid-glass reference and a screenshot of the first shop preview: "I want clean and slick desgin it should not be visually challenging to look at". Version 1 (a card grid) settled the glass: "Plain frost", the browser’s own blur, not the library. Version 2 (the whole shop as one board of tiles) was turned down: "I like the older structure of the shop like this one" (the first Capsule Shop artifact), "feel free to mess around with the machine and everything underneath it", "i will really like any 3D stuff". Version 3, the one now up: the first preview’s two glass cases with real depth (CSS 3D, tilting to the pointer, a press spins an avatar) with a frosted back pane; the machine as a three.js scene (`machine.ts`: a glass globe of 24 simulated capsules, a turn stirs them and one rolls out and opens); the prize as a card that swings in; the shelf as capsules on a glass ledge; unlocks and earning coins as frosted tiles. https://claude.ai/artifact/Lh8vxvNbENcQRwtCr3EXxK (private; `design/prototypes/shop-glass/`, built by the scratchpad script its `main.ts` describes). The shop itself has not changed. Building it would drop LiquidGlass (`lib/vendor/`) and the grid trick in `Case.tsx`, and load three.js on `/shop` (lazily, as the home page does). Found on the way and fixed in `lib/shop/pets.ts`: a canvas exactly 300 px wide was never made square, so its avatar was drawn squashed.
- **Shop rebuilt in the site, waiting for Riyan’s verdict (2 December, uncommitted):** Riyan liked the preview’s 3D machine but found the worn avatar and the grid “too much together” and “still not kinda clean”, and asked for real code with real libraries run locally. `/shop` is now: the worn avatar alone as a three.js figure on a glass disc (`lib/shop/figure3d.ts`, blocks from `build()`; a press spins it a full turn as the flat avatars do, a drag turns it), the nine as plain-frost tiles under it (`app/components/shop/Avatars.tsx`), the three.js machine (`lib/shop/machine3d.ts`) beside the prize card and unlocks, then the shelf and earning tiles; `lib/shop/scene3d.ts` holds what the two scenes share. `Case.tsx` and `lib/vendor/liquidglass.*` were no longer used, and were deleted on 5 December when Riyan asked for a cleanup. Without WebGL the figure falls back to the flat drawing and the machine is not shown (the crank still works). Checked in Chromium only, at 1280 and 390 px; Safari, Firefox and a real phone are not checked.
- **The avatar notices the page (built 1 December on `revamp`, not committed, not merged).** Riyan asked what else the avatars could do, picked two of six ideas, saw them at https://claude.ai/artifact/C9nLVSYusjaDt37PQfjMkq (private; source in `design/prototypes/avatar-reactions/`) and said "I like it go ahead and build it in the actual site I also want it to be like when you click on the avatar it will bounce".
  - **What it does:** the avatar in the corner is a button that bounces when pressed, and it hops with a "+2" when coins are paid. On the home page it also says a line once the reader settles on a stop, Awards or Contact (half a second there, once per place per visit), turns to look, flinches when both Awards eyes open, and names the song when the music badge opens. Each avatar has one trait there: Byte's antenna races while the stop on screen still has coins to pay, Matcha steams harder at Off duty, Onigiri hops faster with the scroll, Boombox stops when no song is on, Ember burns hotter at Ares, Static glitches on a fast scroll, Blindfold lifts its band on Awards once both eyes have opened, Cosmo's sky turns with the scroll, Prism's colours race when coins are paid.
  - **Where the code is:** `lib/shop/mood.ts` (the signals and each trait, pure), `lib/shop/lines.ts` (what it says), `app/components/shop/Pal.tsx` (the behaviour; `Companion.tsx` is now a shell that loads it lazily, so none of this is in the first load). `build()` in `avatars.ts` takes a `lit` switch for Blindfold and Static, and the loop in `pets.ts` gives an avatar with a mood its own clock and has `lookAt()`.
  - **Claude's calls, for Riyan to overrule:** on the home page the avatar no longer links to the shop, since a press cannot both bounce and leave; the bar's "Shop" button is the way in. The traits only run on the home page; in the shop the avatars animate as before. The entrance gets no reaction. The shop does not yet tell a visitor what each avatar's trait is.
  - **The bubble and the captions:** a stop keeps its step caption right above the avatar, so on a stop the bubble is raised to sit above that box (`liftOver` in `mood.ts`). Older, from when the shop shipped and not fixed: on a wide screen the avatar itself covers the end of the legend row ("Report") under the caption.
  - **Checked:** `npm test` passes, 160 tests (9 new: 6 unit, 3 in the browser, and the old "leads back" test now checks the bounce). An independent review found nothing critical or high; its reduced-motion, overlap and screen-reader points are fixed. Seen by Claude only in still screenshots, in purple and red at desktop width. **Not checked:** the motion by eye, a phone, Safari, Firefox, a screen reader.
  - **Placeholders:** every line in `lines.ts` is Claude's (`TODO(content)`), for Riyan to rewrite.
- **Merged and live (30 November, pull request 3):** photos (`public/photos/`, `WINS` and `ROWS` in `content.ts`, `Photo.tsx`; Riyan: "This looks good", and approved making them public); on the globe, a magnifier for the Austin to Dallas hop and steadier pacing (`stops/offduty.ts`; it pulls back out if a long leg follows); and, after Riyan tried the options at https://claude.ai/artifact/8Bp1oaD5w8DdMWSN4wraqK: "i like the archivo font ... keep it flat actually and keep the entire website one colored theme", chosen as one colour everywhere. So labels are Archivo (Martian Mono removed) and the page is one flat colour per visit (`--bg` in `schematic.css`); the scroll-driven colour blending is gone. No texture.
- **Phase:** launched. The site is live; the next features are being chosen.
- **Git:** `main` holds the merged site. On 1 December Claude merged `revamp` (the music and the shop) into `main` and pushed both, when Riyan said "I like it push this to main"; that go-ahead was for that push only, so ask again next time. What follows describes the state before that. `revamp` is ahead with the Gojo colours, the globe journey, the cursor, the entrance, the upright drawings, the rebuilt cards and the Awards section; last pushed on 30 November after Riyan said of the cards "I love this its amazing thank you and push this so i can merege with main". The merge is Riyan's to do. Each push builds a new preview behind Vercel sign-in; its link is on the commit's Vercel check. Pushing `revamp` makes a Vercel preview (behind Vercel sign-in); merging to `main` publishes.
- **Colours** (30 November): "i dont want to give an option to change the color i want to make it purely random", in "the red, blue and purple that Gojo Satoru" uses. Done: `#a24dff`, `#ff2440`, `#2e9bff`, no switch. The values are Claude's reading; there are no official ones.
- **Asked for next** (30 November): interests on the site (videogames, anime, food and more, with ideas from Claude) and a music section showing what Riyan is listening to, on repeat and this month. Riyan uses Apple Music.

## What Riyan has decided

- **Role line:** "CS student at UT Dallas, building across AI Agents, Full Stack and Architecting Solutions." No graduation date anywhere.
- **Purpose:** "an identity of myself, for stuff like internships, research, full time roles and just showing myself off to the world."
- **What a stranger should come away saying:** into system architecture, AI agents and learning; smart, able to do complex work; artistic and driven; has led, worked in teams, hosted a hackathon, part of ACM UTD; social; loves trying food and matcha, Indian music, travel.
- **"Artistic" means:** an eye for other people's work, suggesting the small fixes, wanting to help.
- **The phone:** a cool thing on the side, never the site itself. Its current form is not liked. Redesign it later.
- **Projects:** no single project is the centre. CareRelay (first overall, AWS Austin Agentic AI Hackathon) and Ares (second overall, HackUTD) both appear.
- **The reference that matters most:** lusion.co, mostly lusion.co/about. "Lusion is very good."
- **Scrolling:** buttery, aiming for 120 fps.
- **Palette:** darker.
- **Technical first, cute second** (29 November): "Right now the website is cute but it needs to look more technical. I want the website to be technical by default and then we can add the cute stuff on top of that afterwards." Claude's reading: the crew stops driving the page and becomes a later layer.
- **The plan for The Schematic** (29 November): "Go for it and show it as an artifact."
- **Full page verdict** (29 November, third session): "It looks good i like it." Shorten it: done, 38 → 30.3 screens.
- **Accent** (29 November): no gold. "i feel like purple will be the best actually but i want it so that when you refresh the page its either one of the three colors like red blue or purple." Done: each load picks red, blue or purple at random; the switch stays for trying them.
- **Stack** (29 November): Riyan wants libraries and frameworks, not plain JS/CSS/HTML, asked for a researched proposal, and approved it: "go ahead and follow the architecture that you made". Next.js 16, React 19, TypeScript, Tailwind 4, three.js through React Three Fiber, Lenis, GSAP with ScrollTrigger, Playwright, Vercel. The plan drops drei and pins Next to 16.4.6.
- **How to build it** (29 November): "its all in main right now honestly you can start coding with subagents you dont need to run git worktrees". So: parallel subagents, working on `main`, no worktrees and no separate branch.

## What to do next

1. **Live now and needing attention:** the live site still shows five "Placeholder" frames in Off duty until `revamp` is merged; `/projects` cannot scroll; HeadAI, BSG and Ares wording is unconfirmed.
2. **Riyan reviews the colours and the work below on the Vercel preview.** Merge to `main` only when Riyan says so.
3. **Built on 30 November, on `revamp`. Riyan reviews these next, on a real machine and a real phone:**
   - **Globe** in Off duty, in place of the five empty frames (`stops/offduty.ts`; coastlines from Natural Earth 1:110m, public domain). It travels `JOURNEY` in `content.ts`: Mumbai (originally from), Austin (Riyan's city), then Dallas (lives there now), an arc growing to each. Riyan: "it starts in mumbai then austin then dallas and make it slow", so the stop is deliberately long (`length: 7.5`). A longer hop gets more of the scroll (`schedule` in `offduty.ts`), and the camera eases latitude and longitude on their own because riding the arc over the pole spun the globe. Trips are not on it yet; after adding any, check the zoom, which stays close once it has zoomed in on Texas.
   - **Awards, with Gojo's eyes** (`Awards.tsx`, `AwardsStage.tsx`, `awards.ts`, `linger.ts`): between Leading and Off duty. The cursor's wake lights the giant word; lingering on one side opens that side's eye (on a phone the word is two lines, one eye each, and it mostly plays by itself). Riyan, 30 November: "I like the 1 + 2 idea go ahead and implement that", with a frame of Gojo's eye: "I want a color like that, dont have too much detail on it and make it smooth", placement left to Claude. There is no official hex, so the colours are measured from that frame (`#0f124e #2244c8 #42a6e5 #7ff3f8 #edfeff`, pupil `#2144db`) and stay blue whatever the page's accent. The eyes are drawn in the shader; no anime art is used. Earlier preview of five ideas: https://claude.ai/artifact/YJJS2gNiwNp3dJ5twJDsQH (`design/prototypes/gojo-eyes.html`).
   - **Purple cursor** (`eraser.ts`, drawn by `renderer.ts`): erases what it passes over (no orb or ring since 30 November), stays purple on every colour, mouse only, off under reduced motion. It replaced the Infinity bending Riyan first asked for and then moved on from.
   - **Entrance** (`entrance.ts`, `components/schematic/Entrance.tsx`, the boot script in `layout.tsx`): a figure on a tall chair in a hall, "ようこそ、私の世界へ", then it breaks like glass. An original drawing in homage to Aizen's throne scene, not the character or the manga art. About 6.7 s, **once per tab** (`sessionStorage` key `sch-entrance`, written by the boot script, so a skipped or timed-out entrance counts too; open a new tab to see it again). Any click, key or scroll ends it, and a key that would scroll only skips. Phones show the full name in the top bar while it plays; the role line only appears after it. Never with reduced motion, without WebGL or JavaScript, or for a link to a section. If the 3D has not started within 1.8 s the page is shown instead (on a throttled slow phone it starts at 3.9 s, so those visitors skip it; good 4G starts at 0.9 s).
   - **Music from Last.fm** (built 30 November, committed and merged to `main` on 1 December with the shop; it stays invisible until the two settings below exist in Vercel; previews https://claude.ai/artifact/5khaUc8iLWxzYbG1eZ9ifQ, built by `design/prototypes/music-preview/`). Riyan: "I like this also when i am hovering down starting the project sections i want the music thing to be gone from the header". A badge in the top bar (`NowPlaying.tsx`: the song on now or last, the last five on hover or tap) that fades out once the first project stop reaches the bar, and an "On repeat" section after Off duty, before Contact (`Music.tsx`: the song on now with its cover, eight before it, top five artists of the last 30 days). Both are server-rendered (`lib/music/server.ts`, Last.fm answers kept 60 s, so the home page regenerates at most once a minute) and refresh each minute from `/api/music` (`lib/music/live.ts`). Without the settings below, or if Last.fm fails, the page simply has no music. **To switch it on, Riyan:** makes a free Last.fm account; connects a scrobbler (Marvis Pro or QuietScrob on iPhone, NepTunes on Mac); gets a free API key at last.fm/api/account/create; sets `LASTFM_API_KEY` and `LASTFM_USER` in Vercel's environment variables (never in the repo: it is public). The e2e tests run against a stand-in Last.fm (`tests/fixtures/lastfm.mjs`, via `LASTFM_API_ROOT`). Apple's own API needs the 99 USD a year developer programme and shows no "now playing" or monthly top. Proposed and not picked: an AniList watch log, a games loadout, a food and matcha tasting log and a small wire puzzle.
4. **Then design it** (Impeccable owns design) and plan before building. Any API key goes in Vercel's environment variables: the repository is public.
5. **Left over:** the known gaps above, a favicon, soft focus, the crew.

## How The Schematic is built

**The rule.** The base has to look technical with no characters on screen. The crew is a second pass on top, and nothing in the base may depend on it.

**Claude's reading of "technical"**, which Riyan's reaction supports: the page is drawn the way an engineer draws a system. Thin exact lines, points of light, small measured labels and real depth on true black. It is not a terminal look and not neon on black. The drawings are Riyan's own systems, so the look is also the content.

**How it is made.** There is no three.js and no library. The scene is one fixed 2D canvas with hand-written 3D projection, behind HTML that has no backgrounds of its own.

| File | What it holds |
|---|---|
| `design/prototypes/schematic.html` | The page: styles, top bar, landing, card section, contact block, and the shared drawing code, exposed to the stops as `window.Sch`. It mounts the stops in page order. |
| `design/prototypes/schematic/carerelay.js` | Stop 01, and the reference every other stop imitates. |
| `design/prototypes/schematic/ares.js`, `bsg.js`, `headai.js`, `yolo.js`, `leading.js`, `offduty.js` | Stops 02 to 07. Each registers itself with `Sch.scene({...})`. |
| `design/prototypes/schematic/SCENE_RULES.md` | The contract for a stop, the drawing calls, the visual and copy rules, and how to test one. Read it before changing or adding a stop. |
| `design/prototypes/tools-schematic.tar.gz` | The test scripts and the local server (see "Working on The Schematic"). |

**The page in order.**

- **Landing:** the name, the role line split across the bottom corners, and a small model of the page itself: one core and seven stops, each labelled and linked. The card backs are this same model seen from above.
- **First join:** the camera dives until it looks straight down at the model, the deep colour arrives, and the outlined title "What I'm good at" fills in.
- **Cards:** The Run's timings (one card rises, fans into four, flips), then a one-screen hold. One wire comes down, splits to the four cards and leaves as one. The faces read like spec sheets.
- **Stop 01, CareRelay:** the README's graph (`~/projects/AgenticAIHackathonAWS`): three agents side by side, the merge, a second fan-out to Wellness and Next Steps, Next Steps and Insurance going back and forth, a switch that only a person closes, and one result back to the patient. Earlier prototypes drew Wellness and Next Steps as a chain, which the README does not support.
- **Stop 02, Ares:** the sealed copy as a wire cage holding the agent, the policy proxy and the bait; a fire event flying over to the defender; the kill switch closing; three levers; the report. From the README and `ARCHITECTURE.md` in `~/projects/hackutd2026`. It shows no speed figure, no link and no "my part".
- **Stop 03, BSG:** members through Caddy; the socket to RTC and the rest to the Express server; Central with Postgres; one message reaching the whole room; a submission through Redis to the worker. From the repo in `~/projects/bsg`.
- **Stop 04, HeadAI:** one question to four example models, the answers as points in a box, their average, and the nearest answer kept. From the README in `~/projects/HeadAI`. This differs from the description on Riyan's site (see "Still needed from Riyan").
- **Stop 05, YOLO:** a video frame through STTran into a scene graph, retrieval of the part that matters, a graph network and a language model, one line of description. From the READMEs in `~/projects/YOLO`. The example sentence is marked as an example. The stop assumes STTran's output feeds G-Retriever, which the README implies but does not state.
- **Stop 06, Leading:** one chair and exactly fifteen officers, work going out and coming back, then three podiums. Facts from `PRODUCT.md` only.
- **Stop 07, Off duty:** five empty frames on one wire (friends, music, matcha and coffee, food, trips), each labelled "Placeholder".
- **Contact:** the one hard edge on the page, in the bright accent.

**How the parts join.** The first stop fades in where it stands while the cards scroll away, and the wire from the cards runs into its first node. Every later stop scrolls in and out with its own text, and the wire out of one stop runs down the page into the next. The last wire runs into the contact block. The background colour is computed from scroll position and blended over about a screen, so nothing meets at a border. Leading and Off duty ask for some of the deep colour back (`warm`).

**Accents.** Purple `#a678ff`, red `#ff4b3e` and blue `#4f7dff`, one picked at random on each load, still switchable from the top bar or with keys 1 to 3. Each sets the line accent and the deep colour behind the cards.

**Length.** 30.3 screens. Each stop plays over 70% of the `length` its file asks for (`STOP_PACE` in `schematic.html`), and the card section's timings are compressed into 2.8 screens (section 4.4 screens, 4.0 on phones).

**Motion.** Everything in a stop is a function of scroll position, so scrolling back plays it backwards. The wheel is eased toward its target with a time constant near 130 ms on fine pointers; touch, keys and reduced motion stay native. Nothing bounces.

**What is deliberately missing.** The crew, the phone and Riyan's photos. Under reduced motion the page is a calm version: nothing is pinned and each model is drawn complete, once. Without JavaScript the stops do not appear at all, because their text lives in the stop files. That is a prototype shortcut and the real build must not keep it.

**Known rough edges.**

- Ares: at the end the cage runs partly off the left of the screen.
- HeadAI: the four models are an example, and the meta line says so.
- Leading: the spokes are radial, where every other stop routes wires square.
- Phone: a label near a screen edge can clip at some positions.
- The last small edits of the session (lint tidy-ups in `ares.js`, `bsg.js`, `headai.js`) were tested for errors but not looked at again on screen.
- Not checked at all: the published page in the real viewer, a 120 Hz screen, Safari and Firefox.

## Working on The Schematic

**Run it locally.** Unpack the tools into a scratch folder and start the server, which wraps the page the way the artifact viewer does:

```
mkdir -p <scratch> && tar -xzf design/prototypes/tools-schematic.tar.gz -C <scratch>
node <scratch>/serve.mjs design/prototypes 4310
```

Then open `http://localhost:4310/schematic.html`. Add `?only=ares` (or a comma-separated list) to mount only those stops.

**Test it.**

- `node <scratch>/test-stop.mjs <id> <outDir>` screenshots one stop at ten scroll positions on desktop, five on a phone and once under reduced motion, and prints JSON (mounted, console errors, sideways overflow, caption at each position, frame rate).
- `node <scratch>/test-page.mjs <outDir>` walks the whole page: each stop mid-way, finished, and the hand-off after it, on desktop and phone.
- A stop listed as `!<id>` threw an error and was switched off; the page keeps running without it.
- Last run of the whole page: seven stops mounted, no console errors, no sideways scroll, 60 frames a second in a browser capped at 60.
- The scripts load Playwright from an npx cache path (`~/.npm/_npx/e41f203b7505f1fb/...`) that may need updating.
- `npm run lint` prints 5 warnings and no errors, all from `design/prototypes/kit.js`. Keep it there.

**Change or add a stop.** Read `SCENE_RULES.md`. A stop is one file. A new stop also needs its id in the `STOPS` list near the end of the script in `schematic.html` and a `<script src="schematic/<id>.js">` tag at the bottom of that file.

**Republish to the same link.** From a new conversation, first read the artifact (`Artifact`, action `read`, with the link as `url`), or the publish is refused. Then publish with:

- `url`: the link above
- `file_path`: `design/prototypes/schematic.html`
- `files`: each stop that changed, mapped as `"schematic/<id>.js"` to `design/prototypes/schematic/<id>.js`. Files left out are kept as they are.

Publishing without `url` from a new conversation creates a second artifact, which is not wanted. The page is shared publicly, so a republish is live at once.

**Use subagents for parallel work.** This is what worked on 29 November:

- Split first, so that no two agents touch the same file. Then freeze the shared file while they run.
- One agent per stop, given `SCENE_RULES.md` plus a short brief with that stop's facts, its sources, and what must not be invented. Sonnet was enough. Each took two to three minutes.
- Afterwards, check every agent's wording against the facts, even out the lengths, and run the linter. The agents left unused variables and wrote notes about the README into page copy.

**Hooks in this setup.** A gate refuses the first Bash call of a session, the first Write or Edit of each file, and commands it reads as destructive (`rm -rf`, `pkill`, overwriting an archive). State the facts it asks for and repeat the same call. The first Write of a new file is refused whatever it contains, so write a one-line stub first and the real content second.

## Earlier prototypes

Only The Schematic's and The Crew's files are still in `design/prototypes/`, and only their preview pages are kept on claude.ai; the rest were deleted on 5 December (git history has the files). Riyan's verdict on each:

| Prototype | Verdict | Link |
|---|---|---|
| The Schematic | Current. See the top of this file. | https://claude.ai/artifact/L39gZ3vFKAy9MoTGTXtsZB |
| The Run | See below. | https://claude.ai/artifact/LpJY4Gzu8J1312PaHNtk6w |
| The Crew | Preferred idea, "feels fun", but ran out of content | https://claude.ai/artifact/5GYd8f34BfKotTN5CAU6gh |
| The page that won't stay flat | Liked less than the crew | https://claude.ai/artifact/LgvZKJopFpqrwhBr4goh6k |
| The Course | Liked the scroll motion, then asked for ideas "not related to course maps" | https://claude.ai/artifact/PEpvca82z8fX2aVQooPPc6 |
| The Line | Not chosen | https://claude.ai/artifact/QG5p8NPc4qeFnisEo82zkh |
| The Street | Not chosen | https://claude.ai/artifact/DVaJXWivcW22dpSWBpBVmC |
| The Reel | Not chosen | https://claude.ai/artifact/RomwKNYf3uQG9ArjVQrgQ8 |
| The Canvas | Not chosen | https://claude.ai/artifact/84R6yQRPca8AVKEWGgoTgU |
| The Ticket Wallet | Not chosen | https://claude.ai/artifact/MsN1JKPFJhRVi3SkfErjZJ |

**Riyan on The Run**, 29 November: "The card part that you added should definitely stay for sure, I don't want the live trace of the AI agents, I don't like the landing page, only thing good about it are the little agents, everything else needs work and I don't like how this flows... flowing shouldn't have borders like this, it should naturally change colors or maybe change the scenic view... also I like sort of darker color palette."

- **Kept in The Schematic:** the card section's motion.
- **Removed:** the live trace panel.
- **Redone:** the landing and the flow. Sections no longer meet at hard borders.
- **Held for the second pass:** the little agents.

## How lusion.co/about works

Studied on 29 November at 1440 × 900 in a scripted Chrome. Positions are wheel distance from the top and are approximate. Borrow the ideas, never the assets.

### The page in order

| From (px) | Part | What happens |
|---|---|---|
| 0 | Opening scene | A black-and-white 3D moonscape: a tiny astronaut, a cloud of particles, a beam of light. The wordmark leaves on the first scroll. Two short statements stay pinned in the bottom corners while the camera pulls back for about six screens, until the scene is a small island of light in black. |
| 6,000 | Statement | Two sentences enter from the right and leave to the left, their words fading in one at a time. The island fades out. |
| 9,000 | Team | Faces drawn as clouds of points, falling streaks of light, a floor of glowing contour lines. |
| 14,100 | Brands | Rows of logos that slide sideways as you scroll. |
| 14,900 | Awards, articles, talks | A plain list in front. Behind it, giant outlined words spell "AWARD WINNING MULTI DISCIPLINARY CREATIVE STUDIO". A small glass shard with rainbow edges marks the heading you are on. |
| 16,800 | Black turns blue | See "How its sections join". |
| 17,300 | Area of expertise | The card section. See below. |
| 21,100 | Contact | A sea of white dots wells up from the bottom corners and parts around "Let's work together!", whose letters wobble. |
| 24,000 | Footer | A white sheet slides up over the blue. Scrolling on fills a bar that leads to the next page. |

The whole page is about 27 screens of scrolling. The opening scene alone takes six.

### How its sections join

This is the answer to "it shouldn't have borders".

- **One background for the whole page.** A single full-screen canvas is fixed behind the HTML and draws every colour and scene. The HTML has no backgrounds. With the canvas hidden, the text sits on a blank page.
- **Black turns blue as a straight blend** from `#000000` to `#1a2ffb` across about 1,300 px, which is 1.4 screens. Sampled every 160 px: 0,0,0 → 3,5,24 → 6,11,58 → 10,17,92 → 13,23,125 → 16,30,159 → 20,36,193 → 23,42,226 → 26,47,251.
- **Something straddles the change.** The giant background words start as faint outlines on black, fill in grey as the blue arrives, and the last one ("STUDIO") ends solid white on blue, then leaves as the next heading rises.
- **Old content fades out row by row.** It is not cut off. The next heading rises into the space it leaves.
- **The next scene's floor arrives early.** Between the dark scenes, glowing contour lines well up under the text of the scene before, and later travel up and off the top like an object.
- **Text moves sideways while you scroll down,** so a hand-off feels like a camera move, not a page going by.
- **The top bar changes theme about halfway through a blend,** through a class on `<html>` (`is-black-bg`, `is-blue-bg`, `is-white-bg`).
- **One hard edge on the whole page:** the white footer sheet, used once, to mean "the end".

### The card section

- A heading in two lines with the second indented, a tiny caption and four glyph chips at the top right.
- One card back rises from the bottom edge while the heading leaves.
- Four backs sit fanned and overlapping, each a few degrees off, then separate, each turning at its own angle.
- They flip left to right, one after another, then hold in a row for about two screens with a slow tilt.
- A white tube ribbon swings around behind them the whole time.
- Each face has a title top-left, a pixel glyph top-right, five items with dotted rules, and the title and glyph repeated upside down at the bottom like a playing card.
- The card bodies are drawn in the canvas. The text on them is real HTML, positioned in 3D to sit on each card.

### Scroll feel

- **There is no real scrolling.** The body is `overflow: hidden` and the document is one screen tall. The wheel moves a target and the page eases toward it every frame. No sign of a scroll library.
- **Measured:** after a 480 px wheel burst, the page covered half the distance in about 0.17 s, 90% in about 0.33 s, and had settled by about 0.53 s. That is an ease-out with a time constant near 130 ms, roughly "close a tenth of the remaining gap each frame at 60 Hz". The test browser was only drawing about 30 frames a second, so a real screen may settle faster.
- **The blur is not a blur filter.** No element on the page has a CSS filter, and frames caught mid-scroll show sharp text and sharp rocks. The softness comes from four things: the eased scrolling; depth of field inside the 3D scenes, where near particles go soft; large type and objects that stretch and bend with scroll speed (the wordmark warps like liquid as it leaves, the shard stretches into a streak); and text that arrives line by line through a mask.

### Pointer

- The pointer itself stays the normal arrow. No HTML element follows it.
- It acts on the scene. On the home page it shoves the 3D objects around and leaves a thin wisp with rainbow fringes that fades within about a second. On the about page it stirs the particle cloud and ploughs a channel through the dot sea, where disturbed dots turn into small squares and crosses.
- In the team section a cobalt disc about 140 px wide with a white arrow sat where the pointer was (click for the next person). The pointer was not moved there, so it is not confirmed that the disc follows it.
- The blue appears first as that small disc and later becomes the whole room.

### Images

- Everything is real-time 3D. There are no photographs on this page.
- One colour family per scene: the opening is strictly black, white and grey; the team scene is black with cold white-blue points.
- One strong light per scene, a heavy vignette, and a lot of true black.
- A small subject in a huge space. The astronaut is a few percent of the screen height.
- Detail is carried by particles and fine lines (point-cloud faces, contour lines), not by textures.
- The whole site uses three colours: black, an off-white `#f0f1fa` and the cobalt `#1a2ffb`. Rainbow glints are the rare exception.

### Type and frame

- One family for everything (Aeonik: regular, medium, italic), a mono for small labels (IBM Plex Mono) and Lusion's own pixel font for single-letter glyphs.
- Sizes are tied to the screen width: giant headings are 12% of it (173 px at 1440), statements 4%, list text 1.25%.
- Huge type against tiny captions, with very little in between.
- A row of small "+" marks fixed across the screen on the dark and blue parts.
- Quiet frame: wordmark, a sound button, two pills, and a thin tick at the right edge that shows scroll progress.

### What is HTML and what is canvas

- **HTML:** all real content, meaning headings, lists, captions, card text, footer, the pills. It is moved by transforms to follow the scroll.
- **Canvas (three.js r158, one WebGL canvas):** backgrounds, scenes, the giant background words, card bodies, the ribbon, the shard, the dots.

### What not to take

- Its fonts (Aeonik is commercial, the pixel font is its own), its blue-on-black scheme, the card-back artwork, the ribbon, the astronaut scene, the dot sea, and any text or code.
- Its weak points: no real scrolling, so keyboard scrolling and find-in-page suffer; no `h1` or `h2` anywhere; no reduced-motion rules in its CSS; about 5 MB on desktop; and the home page took about 6 s to show when measured earlier.

## Still needed from Riyan

- Photos (travel, dinners, matcha), songs and named spots. Every prototype has placeholders waiting for them.
- Ares: Riyan's own part, and which link to show.
- CareRelay: teammates' names, or just "built with a team".
- Scale AI hackathon year: the site says 2024, the résumé says 2023.
- BSG's stack: checked against the repo on 29 November. Central, RTC and the worker are Go (Echo and Gorm, Gorilla WebSocket, Selenium). A fourth service, the sign-in server, is Express with Passport. So the site ("three Go services") and the résumé ("Express and Passport, Gorilla WebSockets") are each partly right. Riyan to choose the wording.
- HeadAI's one-liner: the site says it "routes one question to specialist models and merges their answers". Its README says it sends the question to several language models and keeps the answer nearest the average embedding. The prototype follows the README. Riyan to confirm which is true.
- Which version of the project write-ups is the real one (home page, `/projects`, or `app/projects/data.ts`, which Riyan committed on 29 November along with the other older unwired files under `app/`).
- Confirm the targets: work and contact within 10 seconds, loading under 2 seconds, Lighthouse performance at least 80, initial JavaScript at most 150 kB.
- Confirm hosting (assumed Vercel from `main`) and whether `/skills` may redirect.

## Where things are

- `PRODUCT.md`: the facts about Riyan and the site, with open items marked.
- `DESIGN.md`: a record of the old site's look. It is a baseline, not the new direction.
- `.impeccable/critique/`: the critique of the old site (19/36).
- `design/prototypes/`: what is left: The Schematic (`schematic.html`, `schematic/` and its tools), The Crew (`crew.html`, with `kit.css` and `kit.js`), `looks-familiar.html`, `throne-laptop/`, and the untracked `gojo-entrances/` and `veil-3d/`. Previews of finished features were deleted on 5 December.
- `design/prototypes/schematic/`: The Schematic's seven stop files and `SCENE_RULES.md`.
- **Tools for The Schematic:** `design/prototypes/tools-schematic.tar.gz` holds `serve.mjs`, `test-stop.mjs` and `test-page.mjs`. "Working on The Schematic" above says how to use them.
- **Tools from the first session:** `design/prototypes/tools.tar.gz` holds the older scripts and the rules given to that session's helper agents (`PROTOTYPE_RULES.md`, `PLAY_RULES.md`). `test-run.mjs` tests The Run, `lusion-study.mjs` repeats the Lusion study, and `test-schematic.mjs` tested the first slice of The Schematic and no longer matches the page.
- **Temporary folders, wiped by a reboot:** the first session's scratchpad `/private/tmp/claude-501/-Users-riyanmaknojia-projects-personal-website/e8d46b13-d423-4e4c-8070-6211bab76e5e/scratchpad` (scripts, baseline captures) and the second session's `/private/tmp/claude-501/-Users-riyanmaknojia-projects-personal-website/3ba5cf59-a395-4acf-800a-89f01a7d5488/scratchpad` (screenshots of every Schematic test run, in `shots*`, `stops/`, `review/` and `page1` to `page4`). Nothing in them is needed to continue.
- **Frames of Lusion's page from the study:** `/private/tmp/claude-501/-Users-riyanmaknojia-projects-personal-website/e8d46b13-d423-4e4c-8070-6211bab76e5e/scratchpad/inspo-run/lusion-study`. Temporary, and deliberately not copied into the repo because they are pictures of someone else's site.
- **Old site's numbers** (commit 60361e8): Lighthouse mobile 100 / 92 / 96 / 100, LCP 0.9 s, 154 kB of JavaScript on the home page. The baseline screenshots and videos were in the same temporary folder and can be regenerated from that commit.
- **Stack:** keep Next.js 16 and React 19. A throwaway test showed the framework alone is 130 kB and a three.js scene loads as a separate 242 kB chunk.
- **Lint:** `npm run lint` prints 5 warnings and no errors, all from `design/prototypes/kit.js`.
- **The original brief** was pasted into the first session's chat and is not in this repo. Save it as `BRIEF.md` if future sessions should have it. Its rules in short: stop at each checkpoint; Impeccable decides design, ECC decides engineering workflow; no new dependencies before the plan is approved; never invent facts; never push or deploy. Riyan has since relaxed two of these in practice: Riyan committed to `main` and pushed, and told Claude to keep building with subagents without waiting at a checkpoint.

## Notes on working together

These are Claude's observations, not Riyan's instructions.

- Three questions at a time get answered. Long lists don't.
- A built prototype gets a clearer reaction than a description.
- Devpost blocks automated reads. The Ares facts came from the README in `~/projects/hackutd2026`.
- Riyan's replies are short and move fast: "This looks very good", then straight to the next request. Take a short positive reply as a go, but still ask for the explicit yes a checkpoint needs.
- Riyan acts on the repo and the artifact without saying so first: the commit and push to `main`, and sharing the artifact publicly, both happened mid-session. Check `git status` and `git log` before describing the repo's state.
- The project READMEs in `~/projects` are better evidence than one-line descriptions. The old site's line for HeadAI, and the way the earlier prototypes drew CareRelay, did not match their READMEs.
