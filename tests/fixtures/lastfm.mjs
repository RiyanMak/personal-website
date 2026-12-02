// A stand-in for the Last.fm API, so the e2e tests can render the music section without a real account.
// playwright.config.ts starts it and points the site at it with LASTFM_API_ROOT.
import { createServer } from 'node:http'

const PORT = Number(process.env.PORT ?? 4401)
const play = (name, artist, minutesAgo) => ({
  name,
  artist: { '#text': artist },
  album: { '#text': 'An album' },
  url: 'https://www.last.fm/music/x',
  image: [], // no covers, so the tests never reach out to Last.fm's image host
  ...(minutesAgo === null ? { '@attr': { nowplaying: 'true' } } : { date: { uts: String(Math.floor(Date.now() / 1000) - minutesAgo * 60) } }),
})
// built per request, so "minutes ago" is measured from when the site asked
const answers = () => ({
  'user.getrecenttracks': { recenttracks: { track: [play('Nights', 'Frank Ocean', null), play('Tum Hi Ho', 'Arijit Singh', 4), play('Kill Bill', 'SZA', 9), play('Redbone', 'Childish Gambino', 17), play('Starboy', 'The Weeknd', 26), play('Sativa', 'Jhené Aiko', 41)] } },
  'user.gettopartists': { topartists: { artist: [{ name: 'Frank Ocean', playcount: '142', url: 'https://www.last.fm/music/Frank+Ocean' }, { name: 'Arijit Singh', playcount: '118', url: 'https://www.last.fm/music/Arijit+Singh' }] } },
})

createServer((req, res) => {
  const answer = answers()[new URL(req.url, 'http://x').searchParams.get('method')]
  res.writeHead(answer ? 200 : 404, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(answer ?? { error: 3, message: 'Invalid Method' }))
}).listen(PORT)
