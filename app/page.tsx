import { Fragment } from 'react'
import Awards from './components/schematic/Awards'
import Contact from './components/schematic/Contact'
import Deck from './components/schematic/Deck'
import Entrance from './components/schematic/Entrance'
import Hero from './components/schematic/Hero'
import { PhotoRow } from './components/schematic/Photo'
import StageLoader from './components/schematic/StageLoader'
import Stop from './components/schematic/Stop'
import TopBar from './components/schematic/TopBar'
import { ROWS, STOPS } from '@/lib/schematic/content'
import './schematic.css'

export default function Home() {
  return (
    <>
      <TopBar />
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
        <Contact />
      </main>
    </>
  )
}
