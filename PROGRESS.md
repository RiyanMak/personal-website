# Portfolio revamp: progress

Last updated: 29 November 2026, second session.

To resume, open Claude Code in this repo and say: **"Read PROGRESS.md and continue from 'What to do next'."**

## Where we are

- **Phase:** concept (Phase 1 of the brief). Checkpoint 1 is done. Checkpoint 2, picking the world, is still open: in the second session Riyan asked for technical first and cute second, and the first slice of a tenth prototype, "The Schematic", was built and published for it. Riyan's first reaction: "This looks very good."
- **Site code:** untouched. Still on `main`, nothing committed, no `revamp/` branch yet, no dependency added.
- **Direction:** a technical base first: Riyan's own systems drawn as fine line models in one dark, continuous scene, plus the section where expertise cards fan out and flip on scroll. The crew of small agents comes back afterwards as a layer on top.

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
- **Technical first, cute second** (29 November, second session): "Right now the website is cute but it needs to look more technical. I want the website to be technical by default and then we can add the cute stuff on top of that afterwards." Claude's reading: the crew stops driving the page and becomes a later layer.

## Verdict on the latest prototype, "The Run"

Riyan's words, 29 November: "The card part that you added should definitely stay for sure, I don't want the live trace of the AI agents, I don't like the landing page, only thing good about it are the little agents, everything else needs work and I don't like how this flows... flowing shouldn't have borders like this, it should naturally change colors or maybe change the scenic view... also I like sort of darker color palette."

- **Keep:** the card section (one card rises, fans into four, flips to show expertise). The little agents.
- **Remove:** the live trace panel.
- **Redo:** the landing page. Only the agents are good there.
- **Redo:** the flow. Sections must not meet at hard borders. Colour should change naturally, or the scene should change, as you scroll.
- **Change:** go darker.

## All ten prototypes

Files are in `design/prototypes/`. Links are private to Riyan.

| Prototype | Verdict | Link |
|---|---|---|
| The Schematic (first slice) | Latest. Built in the second session for "technical first, cute second". Riyan: "This looks very good." | https://claude.ai/artifact/L39gZ3vFKAy9MoTGTXtsZB |
| The Run | See verdict above. | https://claude.ai/artifact/LpJY4Gzu8J1312PaHNtk6w |
| The Crew | Preferred idea, "feels fun", but ran out of content | https://claude.ai/artifact/5GYd8f34BfKotTN5CAU6gh |
| The page that won't stay flat | Liked less than the crew | https://claude.ai/artifact/LgvZKJopFpqrwhBr4goh6k |
| The Course | Liked the scroll motion, then asked for ideas "not related to course maps" | https://claude.ai/artifact/PEpvca82z8fX2aVQooPPc6 |
| The Line | Not chosen | https://claude.ai/artifact/QG5p8NPc4qeFnisEo82zkh |
| The Street | Not chosen | https://claude.ai/artifact/DVaJXWivcW22dpSWBpBVmC |
| The Reel | Not chosen | https://claude.ai/artifact/RomwKNYf3uQG9ArjVQrgQ8 |
| The Canvas | Not chosen | https://claude.ai/artifact/84R6yQRPca8AVKEWGgoTgU |
| The Ticket Wallet | Not chosen | https://claude.ai/artifact/MsN1JKPFJhRVi3SkfErjZJ |

## What to do next

1. **Riyan finishes judging the first slice of "The Schematic"** (link in the table above). The first reaction on 29 November was "This looks very good." Still unanswered: which accent to keep, whether the two joins flow, and an explicit yes that this is the direction (that yes closes Checkpoint 2).
2. **Build the rest of the page** if the direction holds: Ares, BSG, HeadAI, YOLO, leading, outside of code. Riyan confirming the direction closes Checkpoint 2.
3. **Second pass:** put the crew back on top of the approved base. When that happens is Riyan's call.
4. **Phase 2, the build plan:** files to touch, dependencies with gzipped sizes, device tiers. Riyan approves it (Checkpoint 3) before any site code is written.
5. **Phase 3:** build on a new branch `revamp/<date>`, committing per step, never pushing or deploying.

Done on 29 November: the study of lusion.co/about that Riyan asked for. It is written up further down.

## Plan for the next prototype: "The Schematic"

This is Claude's proposal, rewritten in the second session on 29 November after Riyan asked for technical first and cute second. Riyan approved it in chat the same day with "Go for it", and the first slice is built. It replaces "the crew changes the set", in which the agents drove every change of scene.

**The rule.** The base has to look technical with no characters on screen at all. The crew is a second pass on top, and nothing in the base may depend on it.

**Claude's reading of "technical".** The page is drawn the way an engineer draws a system: thin exact lines, points of light, small measured labels and real depth on true black, close to the feel of lusion.co/about. It is not a terminal look (the old site did that) and not neon on black. The drawings are Riyan's own systems, so the technical look is also the content. This reading is the main thing for Riyan to confirm.

**What changes from The Run.**

| The Run (cute) | The Schematic (technical) |
|---|---|
| Marigold page | True black, one accent |
| Heavy type, pill buttons, thick outlines | Lighter exact type, thin lines, small labels |
| Agents drive every scene | Riyan's systems, drawn as line models, drive every scene |
| Springs that bounce | Damped, exact motion |
| Demos inside boxed panels | Systems drawn straight into the space |

**The idea: every system has a shape, and the page draws those shapes in light.** One dark space. Each system is a fine line model in 3D that runs as you scroll, with a point of light travelling its wires for every hand-off. The camera moves from one model into the next.

- **Landing.** True black. The name very large. Far behind it, small under a single light, one line model running quietly, with small labels pinned to it by leader lines. The role line split into two short statements in the bottom corners. Work, résumé and contact as plain links in a quiet top bar, so an evaluator is always one click away.
- **Cards.** The motion Riyan liked is unchanged: one card rises, fans into four, flips. Only the faces change, to read like spec sheets (thin rules, numbered items, small labels). The deep colour floods in here.
- **CareRelay as its real shape:** three agents side by side, the merge, a second fan-out to Wellness and Next Steps, Next Steps and Insurance going back and forth, the person who confirms, and one result back to the patient. This comes from the graph in the README at `~/projects/AgenticAIHackathonAWS`. The earlier prototypes drew Wellness and Next Steps as a chain, which the README does not support.
- **Ares as its real shape:** the sealed copy as a wire cage, the bait, and the kill switch as a real object that scrolling throws.
- **BSG, HeadAI and YOLO** as smaller shapes.
- **Leading and outside of code,** where the light warms. Photo placeholders stay until Riyan's photos arrive.
- **Contact,** the one hard edge on the page, used once.

**How sections join.** The lines do it. The wires of one model run on and become the next, so something is always on both sides of a change. Giant background lettering that starts as a faint outline and fills in as the new colour arrives can do the same job. A single fixed layer behind the page draws everything, and sections are plain HTML on top with no background of their own. The background colour is worked out from scroll position and blended across at least a full screen of scrolling. This is what The Run lacked: each of its sections was a block with its own background, so every join was an edge, and it had no depth.

**Depth.** Things arrive from a distance and pass close, the way the "What I'm good at" title did in The Run and the way Lusion's camera pulls away from its opening scene.

**Motion.** Exact and damped, with no bounce. Lines draw themselves on. Text arrives line by line. Large type stretches a little with speed. Keep real scrolling, and ease the wheel toward its target with a time constant near 130 ms, close to what Lusion's measured at, written against elapsed time so it holds at 120 Hz. No blur filter over the page.

**Palette.** True black, an off-white line and one accent. The accent is open. The prototype carries a three-way switch so Riyan can pick by eye, starting from the gold of the card backs. Not Lusion's blue.

**Pointer.** It acts on the drawing: lines near it brighten and the nearest part shows its label.

**Where the crew comes back, in the second pass.** Riding the wires as the points of light, sitting on the nodes, carrying the cards in. The base leaves room for them and must not need them.

**Build order.** First the landing, the cards and CareRelay, with the two joins between them, so Riyan can judge the look and the flow on one link. Then the rest of the page.

**What the first slice contains** (`design/prototypes/schematic.html`, built 29 November).

- **Landing:** the name, and a small line model of the page itself: one core and seven stops (CareRelay, Ares, BSG, HeadAI, YOLO, Leading, Off duty). The card backs are this same model seen from above. The crew has seven agents, so each stop has a seat for one in the second pass.
- **First join:** the camera dives until it looks straight down at the model, the deep colour arrives, and the outlined title fills in.
- **Cards:** The Run's timings over the first 3.4 screens, then a one-screen hold. One wire comes down, splits to the four cards, and leaves as one.
- **Second join:** the colour drains back to black and that wire runs on into CareRelay's first node.
- **CareRelay:** the README's graph in 3D. Scrolling moves one case through it, and the last step is a switch that closes when a person confirms.
- **After that:** a plain list of the six stops not drawn yet, then the contact block.
- **Accents:** gold, matcha and signal red, switched from the top bar or with keys 1 to 3.
- **How it is made:** one self-contained file of about 63 kB. The scene is a 2D canvas with hand-written 3D projection, so there is no three.js and no kit file.

**Not in this prototype:** the crew, the phone, and Riyan's photos (placeholders until they arrive).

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
- BSG's stack: the site and the résumé describe it differently.
- Which version of the project write-ups is the real one (home page, `/projects`, or the uncommitted `app/projects/data.ts`).
- Confirm the targets: work and contact within 10 seconds, loading under 2 seconds, Lighthouse performance at least 80, initial JavaScript at most 150 kB.
- Confirm hosting (assumed Vercel from `main`) and whether `/skills` may redirect.

## Where things are

- `PRODUCT.md`: the facts about Riyan and the site, with open items marked.
- `DESIGN.md`: a record of the old site's look. It is a baseline, not the new direction.
- `.impeccable/critique/`: the critique of the old site (19/36).
- `design/prototypes/`: the ten prototypes plus `kit.css` and `kit.js`.
- **Test and study scripts, and the rules given to helper agents:** `/private/tmp/claude-501/-Users-riyanmaknojia-projects-personal-website/e8d46b13-d423-4e4c-8070-6211bab76e5e/scratchpad/scripts`. That folder is temporary and a reboot wipes it. A backup is in `design/prototypes/tools.tar.gz` (unpack with `tar -xzf`). `serve.mjs` serves the prototypes locally the way claude.ai wraps them, `test-run.mjs` tests The Run, `test-schematic.mjs` tests The Schematic (added to the backup in the second session), and `lusion-study.mjs` repeats the Lusion study. The scripts load Playwright from an npx cache path that may need updating.
- **Frames of Lusion's page from the study:** `/private/tmp/claude-501/-Users-riyanmaknojia-projects-personal-website/e8d46b13-d423-4e4c-8070-6211bab76e5e/scratchpad/inspo-run/lusion-study`. Temporary, and deliberately not copied into the repo because they are pictures of someone else's site.
- **Old site's numbers** (commit 60361e8): Lighthouse mobile 100 / 92 / 96 / 100, LCP 0.9 s, 154 kB of JavaScript on the home page. The baseline screenshots and videos were in the same temporary folder and can be regenerated from that commit.
- **Stack:** keep Next.js 16 and React 19. A throwaway test showed the framework alone is 130 kB and a three.js scene loads as a separate 242 kB chunk.
- **Lint:** `npm run lint` prints 5 warnings and no errors, all from `design/prototypes/kit.js`.
- **The original brief** was pasted into the chat and is not in this repo. Save it as `BRIEF.md` if future sessions should have it. Its rules in short: stop at each checkpoint; Impeccable decides design, ECC decides engineering workflow; no new dependencies before the plan is approved; never invent facts; never push or deploy.

## Notes on working together

These are Claude's observations, not Riyan's instructions.

- Three questions at a time get answered. Long lists don't.
- A built prototype gets a clearer reaction than a description.
- Devpost blocks automated reads. The Ares facts came from the README in `~/projects/hackutd2026`.
