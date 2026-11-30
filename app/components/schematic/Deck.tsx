import { CARDS } from '@/lib/schematic/content'

const TAU = Math.PI * 2

// The card backs are the landing model seen in plan: one core, seven stops, an R. Built once, on the server.
function backSvg(): string {
  const at = (r: number, a: number) => [(100 + Math.cos(a) * r).toFixed(1), (140 + Math.sin(a) * r).toFixed(1)]
  let s = '<svg viewBox="0 0 200 280" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">'
  s += '<rect x="10" y="10" width="180" height="260" rx="8"/><rect x="18" y="18" width="164" height="244" rx="4" stroke-dasharray="1.5 5"/>'
  s += '<circle cx="100" cy="140" r="30"/><circle cx="100" cy="140" r="37" stroke-width="0.8"/><circle cx="100" cy="140" r="74" stroke-width="0.8"/>'
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * TAU, [x1, y1] = at(42, a), [x2, y2] = at(i % 2 ? 48 : 55, a)
    s += `<path d="M${x1} ${y1}L${x2} ${y2}" stroke-width="0.8"/>`
  }
  for (let i = 0; i < 7; i++) {
    const [x, y] = at(74, -Math.PI / 2 + (i / 7) * TAU)
    s += `<circle cx="${x}" cy="${y}" r="11" fill="#060605"/><circle cx="${x}" cy="${y}" r="2.4" fill="currentColor" stroke="none"/>`
  }
  const letter = (x: number, y: number, size: number, flip = false) =>
    `<text x="${x}" y="${y}" fill="currentColor" stroke="none" style="font-family:var(--sans)" font-weight="600" font-size="${size}" text-anchor="middle"${flip ? ` transform="rotate(180 ${x} ${y - size * 0.35})"` : ''}>R</text>`
  s += letter(100, 152, 34) + letter(32, 44, 16) + letter(168, 248, 16, true)
  return s + '<path d="M72 30 100 48 128 30M72 250 100 232 128 250" stroke-width="1"/></svg>'
}

const BACK = backSvg()
const two = (n: number) => String(n).padStart(2, '0')

export default function Deck() {
  return (
    <section className="deck-sec" id="skills" aria-labelledby="skills-h">
      <div className="deck-pin">
        <h2 className="deck-title" id="skills-h" tabIndex={-1}><span className="fxw">What I’m good at</span></h2>
        <div className="deck">
          {CARDS.map((card, i) => (
            <article className="pcard" key={card.title}>
              <div className="inner">
                {/* Both SVG strings are constants written in this repo. */}
                <div className="back" aria-hidden="true" dangerouslySetInnerHTML={{ __html: BACK }} />
                <div className="face">
                  <header>
                    <h3>{card.title}</h3>
                    <svg viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: card.icon }} />
                  </header>
                  <ul>{card.items.map(item => <li key={item}>{item}</li>)}</ul>
                  <footer className="label"><span>{card.items.length} skills</span><span>{two(i + 1)} / {two(CARDS.length)}</span></footer>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
