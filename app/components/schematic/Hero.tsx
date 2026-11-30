import { SITE, STOPS } from '@/lib/schematic/content'

export default function Hero() {
  return (
    <section className="hero" id="top" aria-labelledby="name">
      <div className="hero-pin">
        <h1 id="name">
          <span className="ln"><span>Riyan</span></span> <span className="ln"><span>Maknojia</span></span>
        </h1>
        <div className="hero-foot" id="hero-foot">
          <p className="role"><span>{SITE.roleLead}</span> <span>{SITE.roleRest}</span></p>
          <p className="fig label">Plan of this page: one core, seven stops. Scroll to go in.</p>
        </div>
        <ul className="tags label" id="hub-tags" aria-label="The seven stops">
          {STOPS.map((stop, i) => (
            <li key={stop.id}><b>{String(i + 1).padStart(2, '0')}</b>{stop.name}</li>
          ))}
        </ul>
      </div>
    </section>
  )
}
