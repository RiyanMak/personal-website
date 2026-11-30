import Contact from './components/schematic/Contact'
import Deck from './components/schematic/Deck'
import Entrance from './components/schematic/Entrance'
import Hero from './components/schematic/Hero'
import StageLoader from './components/schematic/StageLoader'
import Stop from './components/schematic/Stop'
import TopBar from './components/schematic/TopBar'
import { STOPS } from '@/lib/schematic/content'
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
        {STOPS.map(stop => <Stop key={stop.id} stop={stop} />)}
        <Contact />
      </main>
    </>
  )
}
