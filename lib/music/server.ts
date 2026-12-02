// Server only: asks Last.fm for Riyan's listening. The API key never leaves the server.
// Set LASTFM_API_KEY and LASTFM_USER where the site is hosted; without them the page simply has no music.
import { RECENT, TOP, parseRecent, parseTopArtists, type Listening } from './lastfm'

const ROOT = 'https://ws.audioscrobbler.com/2.0/'
export const FRESH = 60 // seconds an answer is kept before Last.fm is asked again

export async function getListening(): Promise<Listening | null> {
  const key = process.env.LASTFM_API_KEY, user = process.env.LASTFM_USER
  if (!key || !user) return null
  const root = process.env.LASTFM_API_ROOT || ROOT // the e2e tests point this at a local stand-in for Last.fm
  const ask = async (method: string, extra: Record<string, string>): Promise<unknown> => {
    const url = new URL(root)
    url.search = new URLSearchParams({ method, user, api_key: key, format: 'json', ...extra }).toString()
    const res = await fetch(url, { next: { revalidate: FRESH } })
    if (!res.ok) throw new Error(`Last.fm ${method} answered ${res.status}`)
    return res.json()
  }
  try {
    const [recent, top] = await Promise.all([
      ask('user.getrecenttracks', { limit: String(RECENT) }),
      ask('user.gettopartists', { period: '1month', limit: String(TOP) }),
    ])
    const tracks = parseRecent(recent)
    return tracks.length ? { tracks, artists: parseTopArtists(top), checkedAt: Math.floor(Date.now() / 1000) } : null
  } catch (error) {
    console.error('Could not read listening from Last.fm, so the page shows no music:', error instanceof Error ? error.message : error)
    return null
  }
}
