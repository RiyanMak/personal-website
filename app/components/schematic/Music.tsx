'use client'

// "On repeat": the song on now (or last), the plays before it, and the most played artists of the last 30 days.
import type { Listening } from '@/lib/music/lastfm'
import { ago } from '@/lib/music/lastfm'
import { useListening } from '@/lib/music/live'
import { Bars, Cover, TrackRow } from './MusicParts'

export default function Music({ initial }: { initial: Listening }) {
  const { listening, now } = useListening(initial)
  const [song, ...before] = listening.tracks
  if (!song) return null
  const most = listening.artists[0]?.plays ?? 1
  const state = song.playing ? 'Playing now' : song.at ? `Last played ${ago(song.at, now)}` : 'Last played'
  return (
    <section className="music" id="music" aria-labelledby="music-h">
      <div className="m-head">
        <h2 id="music-h" tabIndex={-1}>On repeat</h2>
        <p className="lede">What I have been playing on Apple Music, live.</p>
      </div>
      <div className="m-grid">
        <figure className="m-now">
          <Cover track={song} size={340} className="m-cover" />
          <figcaption>
            <p className="label m-live"><Bars playing={song.playing} />{state}</p>
            <p className="m-title">{song.name}</p>
            <p className="m-by">{song.album ? `${song.artist} · ${song.album}` : song.artist}</p>
          </figcaption>
        </figure>
        {before.length > 0 && (
          <div>
            <p className="label">Recently played</p>
            <ol className="m-list">{before.map(t => <TrackRow key={`${t.name}-${t.at}`} track={t} now={now} />)}</ol>
          </div>
        )}
        {listening.artists.length > 0 && (
          <div>
            <p className="label">Most played, last 30 days</p>
            <ol className="m-top">
              {listening.artists.map(a => (
                <li key={a.name}>
                  <span>{a.name}</span>
                  <span className="m-bar" aria-hidden="true"><i style={{ width: `${Math.round((a.plays / most) * 100)}%` }} /></span>
                  <em>{a.plays} plays</em>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
      <p className="m-src">Via Last.fm, updated every minute</p>
    </section>
  )
}
