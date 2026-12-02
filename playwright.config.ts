import { defineConfig } from '@playwright/test'

const PORT = 4400
const LASTFM_PORT = 4401
// Unit tests run in Node with no browser and no server, so they stay fast while the app is mid-change.
const unitOnly = !!process.env.UNIT

export default defineConfig({
  reporter: 'list',
  projects: [
    { name: 'unit', testDir: 'tests/unit' },
    {
      name: 'e2e',
      testDir: 'tests/e2e',
      use: {
        baseURL: `http://localhost:${PORT}`,
        channel: 'chrome',
        viewport: { width: 1440, height: 900 },
        launchOptions: { args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] },
      },
    },
  ],
  // a stand-in for Last.fm comes up first, since the build already asks it for the music
  webServer: unitOnly
    ? undefined
    : [
        { command: `PORT=${LASTFM_PORT} node tests/fixtures/lastfm.mjs`, url: `http://localhost:${LASTFM_PORT}/?method=user.gettopartists`, reuseExistingServer: false },
        {
          command: `npm run build && npm run start -- -p ${PORT}`,
          url: `http://localhost:${PORT}`,
          reuseExistingServer: false,
          timeout: 240_000,
          env: { LASTFM_API_ROOT: `http://localhost:${LASTFM_PORT}/`, LASTFM_API_KEY: 'test', LASTFM_USER: 'test' },
        },
      ],
})
