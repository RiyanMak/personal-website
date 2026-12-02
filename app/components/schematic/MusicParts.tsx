import Image from 'next/image'
import { ago, type Track } from '@/lib/music/lastfm'

/** Three bars that bounce while a song is on, and lie still when it is not. */
export function Bars({ playing }: { playing: boolean }) {
  return <span className={playing ? 'eq' : 'eq still'} aria-hidden="true"><i /><i /><i /></span>
}

/** The album cover, or a plain drawn record when Last.fm has none. */
export function Cover({ track, size, className }: { track: Track; size: number; className: string }) {
  if (!track.art) return <span className={`${className} m-disc`} aria-hidden="true" />
  return <Image className={className} src={track.art} width={size} height={size} sizes={`${size}px`} alt="" />
}

export function TrackRow({ track, now }: { track: Track; now: number }) {
  return (
    <li className="m-row">
      <Cover track={track} size={44} className="m-art" />
      <span className="m-what"><b>{track.name}</b><span>{track.artist}</span></span>
      <span className="m-when">
        {track.playing ? <><Bars playing /><span className="sr">Playing now</span></> : track.at ? ago(track.at, now) : null}
      </span>
    </li>
  )
}
