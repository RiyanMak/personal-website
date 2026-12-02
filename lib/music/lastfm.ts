// Riyan's listening, as Last.fm reports it: a scrobbler app logs his Apple Music plays there. These read Last.fm's
// answers, which are outside data, so every field is checked and anything malformed is left out.

export interface Track {
  name: string
  artist: string
  album: string
  /** A Last.fm cover, or null when there is none worth showing. */
  art: string | null
  url: string
  playing: boolean
  /** When it was played, in Unix seconds; null for the song on now. */
  at: number | null
}
export interface TopArtist { name: string; plays: number; url: string }
export interface Listening {
  tracks: Track[]
  artists: TopArtist[]
  /** When Last.fm was asked, in Unix seconds: what "4 min ago" counts from until the browser's own clock takes over. */
  checkedAt: number
}

export const RECENT = 9 // the song on now (or last), and eight before it
export const TOP = 5
// next.config.ts allows covers from this host only, so a cover from anywhere else is dropped
export const ART_HOST = 'https://lastfm.freetls.fastly.net/'
const PLACEHOLDER = '2a96cbd8b46e442fc41c2b86b821562f' // Last.fm's grey star, sent when a song has no cover

const fields = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {})
const text = (v: unknown) => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '')
// Last.fm sends a single item as an object rather than a list of one
const items = (v: unknown): unknown[] => (Array.isArray(v) ? v : v && typeof v === 'object' ? [v] : [])
const https = (v: unknown) => (text(v).startsWith('https://') ? text(v) : '')

function cover(images: unknown): string | null {
  const largest = items(images).map(image => text(fields(image)['#text'])).filter(Boolean).at(-1)
  return largest?.startsWith(ART_HOST) && !largest.includes(PLACEHOLDER) ? largest : null
}

export function parseRecent(json: unknown, limit = RECENT): Track[] {
  return items(fields(fields(json).recenttracks).track).flatMap((raw): Track[] => {
    const t = fields(raw), artist = fields(t.artist)
    const name = text(t.name), by = text(artist['#text']) || text(artist.name)
    if (!name || !by) return []
    const at = Number(text(fields(t.date).uts))
    return [{
      name,
      artist: by,
      album: text(fields(t.album)['#text']),
      art: cover(t.image),
      url: https(t.url),
      playing: text(fields(t['@attr']).nowplaying) === 'true',
      at: at > 0 ? at : null,
    }]
  }).slice(0, limit)
}

export function parseTopArtists(json: unknown, limit = TOP): TopArtist[] {
  return items(fields(fields(json).topartists).artist).flatMap((raw): TopArtist[] => {
    const a = fields(raw), name = text(a.name), plays = Number(text(a.playcount))
    return name && plays > 0 ? [{ name, plays, url: https(a.url) }] : []
  }).slice(0, limit)
}

/** How long ago a play was, in the page's words. Both times are Unix seconds. */
export function ago(at: number, now: number): string {
  const s = Math.max(0, now - at)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  return `${Math.floor(s / 86400)} d ago`
}
