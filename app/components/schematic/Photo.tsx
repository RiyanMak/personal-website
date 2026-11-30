// Riyan's photos. In a row after a stop each one grows with its own shape (--r), so they all come out the same height,
// uncropped. The winning shots in Awards share one frame instead, cropped to it around their `focus`.

import Image from 'next/image'
import type { CSSProperties } from 'react'
import type { Shot } from '@/lib/schematic/content'

const shape = (shot: Shot) => ({ '--r': shot.width / shot.height }) as CSSProperties

export default function Photo({ shot, sizes }: { shot: Shot; sizes: string }) {
  const src = `/photos/${shot.file}.webp`
  const image = <Image src={src} width={shot.width} height={shot.height} alt={shot.alt} sizes={sizes} style={shot.focus ? { objectPosition: shot.focus } : undefined} />
  return shot.open ? <a href={src} target="_blank" rel="noopener">{image}</a> : image
}

export function PhotoRow({ shots }: { shots: Shot[] }) {
  const total = shots.reduce((sum, shot) => sum + shot.width / shot.height, 0)
  return (
    <div className="shots" style={{ '--sum': total } as CSSProperties}>
      {shots.map(shot => (
        <figure key={shot.file} style={shape(shot)}>
          <Photo shot={shot} sizes={`(max-width: 720px) 92vw, ${Math.round((92 * shot.width) / shot.height / total)}vw`} />
          {shot.caption && <figcaption>{shot.caption}</figcaption>}
        </figure>
      ))}
    </div>
  )
}
