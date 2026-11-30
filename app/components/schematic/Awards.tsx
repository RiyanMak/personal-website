import { STOPS } from '@/lib/schematic/content'
import AwardsStage from './AwardsStage'

// The placings are the ones already written on their projects' stops.
const WON = STOPS.filter(stop => stop.award)

export default function Awards() {
  return (
    <section className="awards" id="awards" aria-labelledby="awards-h">
      <h2 id="awards-h" className="sr">Awards</h2>
      <div className="awards-stage" aria-hidden="true">
        <p className="awards-word">Awards</p>
        <AwardsStage />
      </div>
      <ul>
        {WON.map(stop => <li key={stop.id}><b>{stop.name}</b><span>{stop.award}</span></li>)}
      </ul>
    </section>
  )
}
