import type { Listening } from '@/lib/music/lastfm'
import { SITE, STOPS } from '@/lib/schematic/content'
import ShopLink from '../shop/ShopLink'
import NowPlaying from './NowPlaying'

export default function TopBar({ listening }: { listening: Listening | null }) {
  return (
    <header className="bar">
      <a className="mark" href="#top" aria-label="Riyan Maknojia, back to top">
        <span className="full">Riyan Maknojia</span>
        <span className="short" aria-hidden="true">RM</span>
      </a>
      {listening && <NowPlaying initial={listening} />}
      <nav aria-label="Sections">
        <a href={`#${STOPS[0].id}`} id="work">Work</a>
        <a className="wide" href={SITE.github} target="_blank" rel="noopener">GitHub</a>
        <a className="wide" href={SITE.linkedin} target="_blank" rel="noopener">LinkedIn</a>
        <a href={SITE.resume} target="_blank" rel="noopener">Résumé</a>
        <ShopLink />
        <a href="#contact">Contact</a>
      </nav>
    </header>
  )
}
