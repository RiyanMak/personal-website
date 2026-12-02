import { expect, test } from '@playwright/test'
import { ago, parseRecent, parseTopArtists } from '../../lib/music/lastfm'

const ART = 'https://lastfm.freetls.fastly.net/i/u/300x300/abc.jpg'
const PLACEHOLDER = 'https://lastfm.freetls.fastly.net/i/u/300x300/2a96cbd8b46e442fc41c2b86b821562f.png'
const track = (name: string, extra: Record<string, unknown> = {}) => ({
  name,
  artist: { '#text': 'Frank Ocean' },
  album: { '#text': 'Blonde' },
  url: 'https://www.last.fm/music/Frank+Ocean/_/Nights',
  image: [{ size: 'small', '#text': ART.replace('300x300', '34s') }, { size: 'extralarge', '#text': ART }],
  date: { uts: '1764500000' },
  ...extra,
})

test('reads recent plays: the song on now first, with its largest cover', () => {
  const playing = track('Nights', { '@attr': { nowplaying: 'true' }, date: undefined })
  const tracks = parseRecent({ recenttracks: { track: [playing, track('Pink + White')] } })
  expect(tracks).toEqual([
    { name: 'Nights', artist: 'Frank Ocean', album: 'Blonde', art: ART, url: 'https://www.last.fm/music/Frank+Ocean/_/Nights', playing: true, at: null },
    { name: 'Pink + White', artist: 'Frank Ocean', album: 'Blonde', art: ART, url: 'https://www.last.fm/music/Frank+Ocean/_/Nights', playing: false, at: 1764500000 },
  ])
})

test('keeps at most the asked number of plays, since Last.fm adds the song on now to the limit', () => {
  const many = Array.from({ length: 12 }, (_, i) => track(`Song ${i}`))
  expect(parseRecent({ recenttracks: { track: many } }, 9)).toHaveLength(9)
})

test('a single play may come as an object rather than a list', () => {
  expect(parseRecent({ recenttracks: { track: track('Solo') } }).map(t => t.name)).toEqual(['Solo'])
})

test('drops covers that are Last.fm\'s grey star or that live on any other host', () => {
  const grey = track('Grey', { image: [{ size: 'extralarge', '#text': PLACEHOLDER }] })
  const elsewhere = track('Elsewhere', { image: [{ size: 'extralarge', '#text': 'https://evil.example/x.jpg' }] })
  const plain = track('Plain', { image: [{ size: 'extralarge', '#text': 'http://lastfm.freetls.fastly.net/i/u/300x300/abc.jpg' }] })
  expect(parseRecent({ recenttracks: { track: [grey, elsewhere, plain] } }).map(t => t.art)).toEqual([null, null, null])
})

test('skips malformed plays and survives answers that are not what Last.fm promises', () => {
  const broken = [{ name: '' }, { name: 'No artist' }, null, 7, track('Fine')]
  expect(parseRecent({ recenttracks: { track: broken } }).map(t => t.name)).toEqual(['Fine'])
  for (const junk of [null, undefined, 'text', 42, {}, { error: 6, message: 'User not found' }, { recenttracks: null }]) {
    expect(parseRecent(junk)).toEqual([])
    expect(parseTopArtists(junk)).toEqual([])
  }
})

test('reads top artists with their play counts, dropping ones without a count', () => {
  const artists = [
    { name: 'Frank Ocean', playcount: '142', url: 'https://www.last.fm/music/Frank+Ocean' },
    { name: 'Arijit Singh', playcount: '118', url: 'javascript:alert(1)' },
    { name: 'Nobody', playcount: 'many' },
  ]
  expect(parseTopArtists({ topartists: { artist: artists } })).toEqual([
    { name: 'Frank Ocean', plays: 142, url: 'https://www.last.fm/music/Frank+Ocean' },
    { name: 'Arijit Singh', plays: 118, url: '' },
  ])
})

test('says how long ago a play was in the words the page uses', () => {
  const now = 1764500000
  expect(ago(now - 20, now)).toBe('just now')
  expect(ago(now - 4 * 60, now)).toBe('4 min ago')
  expect(ago(now - 3 * 3600 - 59, now)).toBe('3 h ago')
  expect(ago(now - 2 * 86400, now)).toBe('2 d ago')
  expect(ago(now + 30, now)).toBe('just now') // a clock a little ahead is not "in the future"
})
