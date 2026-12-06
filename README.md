# riyanmaknojia.com

Riyan Maknojia's portfolio: one dark page on which each project is drawn as a fine-line 3D model that plays out as you scroll. A small shop at `/shop` sells nothing: coins earned by exploring the page buy avatars and unlocks.

Live at [riyanmaknojia.com](https://riyanmaknojia.com).

## Stack

Next.js 16 (App Router), React 19 and TypeScript. three.js draws the 3D, through React Three Fiber on the home page; GSAP (with ScrollTrigger) and Lenis drive the scrolling. Playwright runs the tests, and Vercel deploys `main`.

## Run it

```sh
npm install
npm run dev
```

Then open http://localhost:3000.

| Command | What it does |
|---|---|
| `npm run build && npm start` | Builds and serves the site as Vercel does |
| `npm test` | Builds the site, serves it on port 4400 next to a stand-in Last.fm, and runs every test |
| `npm run test:unit` | Runs only the unit tests, without a build |
| `npm run lint` | Runs ESLint |

The browser tests run in an installed Google Chrome with its Metal graphics backend (`playwright.config.ts`), so they expect a Mac, and they need ports 4400 and 4401 free.

The music section reads Last.fm. It shows only when `LASTFM_API_KEY` and `LASTFM_USER` are set: put them in `.env.local` to see it locally, or in Vercel's environment variables. Never commit them; the repository is public.

## Where things are

| Path | What it holds |
|---|---|
| `app/` | The home page (`page.tsx`), the shop (`shop/`), the music API (`api/music/`), the sitemap and the robots file |
| `app/components/` | The home page's sections (`schematic/`) and the shop's parts (`shop/`) |
| `lib/schematic/` | The 3D page: `content.ts` holds every word on it, `kit.ts` the camera and drawing calls, `stops/` one file per project |
| `lib/shop/`, `lib/music/` | The shop's rules and drawings; the Last.fm client |
| `tests/` | Playwright tests: `e2e/` in a browser, `unit/` without one |
| `design/prototypes/` | Previews of ideas not built yet |
| `PROGRESS.md` | Where the work stands, what was decided and what comes next |
| `PRODUCT.md` | The facts about Riyan and the site |
