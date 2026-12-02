'use client'

// The badge in the top bar: the song on now (or last), and on hover or tap the last five. It belongs to the opening
// screens, so it steps out of the bar once the first project reaches it.
import { useEffect, useRef, useState } from 'react'
import type { Listening } from '@/lib/music/lastfm'
import { useListening } from '@/lib/music/live'
import { STOPS } from '@/lib/schematic/content'
import { did } from '@/lib/schematic/dom'
import { Bars, TrackRow } from './MusicParts'

const SHOWN = 5

export default function NowPlaying({ initial }: { initial: Listening }) {
  const { listening, now } = useListening(initial)
  const [open, setOpen] = useState(false)
  const [gone, setGone] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const hovering = useRef(false) // a mouse over the badge already opened it, so a click keeps it open

  useEffect(() => {
    const first = document.getElementById(STOPS[0].id), bar = root.current?.closest('.bar')
    if (!first || !bar) return
    const check = () => {
      const past = first.getBoundingClientRect().top <= bar.getBoundingClientRect().bottom
      setGone(past)
      if (past) setOpen(false)
    }
    check()
    addEventListener('scroll', check, { passive: true })
    addEventListener('resize', check)
    return () => {
      removeEventListener('scroll', check)
      removeEventListener('resize', check)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    did('repeat')
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false) }
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', away)
    addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', away)
      removeEventListener('keydown', escape)
    }
  }, [open])

  const song = listening.tracks[0]
  if (!song) return null
  return (
    <div
      className={gone ? 'm-badge gone' : 'm-badge'}
      ref={root}
      inert={gone}
      onPointerEnter={e => { if (e.pointerType === 'mouse') { hovering.current = true; setOpen(true) } }}
      onPointerLeave={e => { if (e.pointerType === 'mouse') { hovering.current = false; setOpen(false) } }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls="m-pop"
        aria-label={`${song.playing ? 'Listening to' : 'Last played'} ${song.name} by ${song.artist}. Show recently played`}
        onClick={() => setOpen(o => hovering.current || !o)}
      >
        <Bars playing={song.playing} />
        <span className="m-badge-text">{song.name} · {song.artist}</span>
      </button>
      <div className="m-pop" id="m-pop" hidden={!open}>
        <p className="label">Recently played</p>
        <ol>{listening.tracks.slice(0, SHOWN).map(t => <TrackRow key={`${t.name}-${t.at}`} track={t} now={now} />)}</ol>
        <a className="go" href="#music" onClick={() => setOpen(false)}>See more</a>
      </div>
    </div>
  )
}
