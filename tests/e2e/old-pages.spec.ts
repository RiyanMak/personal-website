import { expect, test } from './helpers'

// Addresses from the old site that must keep working. The /projects and /skills pages are gone, so they send people home.
for (const path of ['/projects', '/skills'])
  test(`${path} redirects to the home page`, async ({ request }) => {
    const response = await request.get(path, { maxRedirects: 0 })
    expect(response.status()).toBe(308)
    expect(response.headers().location).toBe('/')
  })

for (const path of ['/resume.pdf', '/sitemap.xml', '/robots.txt'])
  test(`${path} resolves`, async ({ request }) => {
    expect((await request.get(path)).status()).toBe(200)
  })
