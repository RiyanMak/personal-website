# Code copied in from other projects

## `liquidglass.js`

- **What:** LiquidGlass 1.0.3 by ybouane, the WebGL glass on the shop's display case (`app/components/shop/Case.tsx`).
- **From:** `https://cdn.jsdelivr.net/npm/@ybouane/liquidglass@1.0.3/dist/index.js`, copied on 1 December 2026. Three changes, each small:
  1. The last line, a pointer to a source map that is not here, was removed.
  2. A first line switches the linter off for the file, and the bundle's one lint directive of its own (a comment) was removed, since the linter reports it as unused once the file is off.
  3. A fix in `buildFontBlocks` (marked "Changed from the published 1.0.3"): a font address written relative to its stylesheet is made absolute. Without it the library fetched this site's fonts relative to the page and got three 404s on every load. Worth reporting upstream.
- **Licence:** MIT, as stated in the package's `package.json` and README. The package ships no licence file. The bundle includes html-to-image (MIT, by bubkoo).
- **Why it is copied and not installed:** the npm package runs `patch-package` after install, which is not one of its dependencies, so `npm install` fails. The built file needs nothing else.
- **To update:** download the new version's `dist/index.js` over this file, make the same changes (the third only if upstream still has the bug), and check `liquidglass.d.ts` still matches what the shop calls.
