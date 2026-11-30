import { defineConfig } from '@playwright/test'

const PORT = 4400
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
  webServer: unitOnly
    ? undefined
    : { command: `npm run build && npm run start -- -p ${PORT}`, url: `http://localhost:${PORT}`, reuseExistingServer: false, timeout: 240_000 },
})
