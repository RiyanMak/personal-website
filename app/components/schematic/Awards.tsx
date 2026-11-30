import { STOPS, WINS } from '@/lib/schematic/content'
import AwardsStage from './AwardsStage'
import Photo, { shape } from './Photo'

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
        {WON.map(stop => {
          const shot = WINS[stop.id]
          return (
            <li key={stop.id} style={shot && shape(shot)}>
              {shot && <Photo shot={shot} sizes="(max-width: 720px) 92vw, 40vw" />}
              <b>{stop.name}</b><span>{stop.award}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
