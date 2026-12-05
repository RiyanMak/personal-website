import { Fragment } from 'react'
import Awards from './components/schematic/Awards'
import CarveStage from './components/schematic/CarveStage'
import Contact from './components/schematic/Contact'
import Deck from './components/schematic/Deck'
import Entrance from './components/schematic/Entrance'
import Hero from './components/schematic/Hero'
import Music from './components/schematic/Music'
import { PhotoRow } from './components/schematic/Photo'
import StageLoader from './components/schematic/StageLoader'
import Stop from './components/schematic/Stop'
import TopBar from './components/schematic/TopBar'
import Companion from './components/shop/Companion'
import Earner from './components/shop/Earner'
import { getListening } from '@/lib/music/server'
import { ROWS, STOPS } from '@/lib/schematic/content'
import './schematic.css'

export default async function Home() {
  // rendered with the listening of the moment (kept 60 s), so the music is in the HTML and nothing shifts on load
  const listening = await getListening()
  return (
    <>
      <TopBar listening={listening} />
      <Entrance />
      <StageLoader />
      <main>
        <Hero />
        <Deck />
        {STOPS.map(stop => (
          <Fragment key={stop.id}>
            <Stop stop={stop} />
            {ROWS[stop.id] && <PhotoRow shots={ROWS[stop.id]!} />}
            {/* Leading ends on the three hackathon podiums; this is where they are shown. */}
            {stop.id === 'leading' && <Awards />}
          </Fragment>
        ))}
        {listening && <Music initial={listening} />}
        {/* The ending: the contact block waits under a wall of words that Hollow Purple carves open. */}
        <div className="ending">
          <CarveStage />
          <Contact />
        </div>
      </main>
      <Earner />
      <Companion home listening={listening} />
    </>
  )
}
