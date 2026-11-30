// Stop 06: Leading. People, not software: one chair and fifteen officers, then three podiums.
(() => {
  const { Y0, P3, edge, pulse, term, box, ring, span, keyed, eInOut, live } = Sch

  const CX = -2.5, R = 3.4, N = 15
  // Fifteen officers on a ring around the chair. The half-step offset keeps the left and right of the chair clear.
  const OFF = Array.from({ length: N }, (_, i) => {
    const a = ((i + 0.5) / N) * Math.PI * 2
    return [CX + R * Math.cos(a), R * Math.sin(a)]
  })
  const OUT = OFF.map(p => P3([CX, 0], p))
  const BACK = OFF.map(p => P3(p, [CX, 0]))
  const PODS = [['CareRelay', 'first overall', -1.9], ['Ares', 'second overall', 0], ['HeadAI', 'first place', 1.9]].map(([t, note, z]) => ({ t, note, z }))
  const PX = 5.8

  const tags = [
    { id: 'CHAIR', t: 'Chair', note: 'RiverHacks', at: [CX - 0.45, Y0, 0], ax: '-100%', ay: '-50%' },
    { id: 'OFF', t: '15 officers', at: [CX, Y0 + 0.9, -R - 0.5], from: 0.12 },
    ...PODS.map((p, i) => ({ id: 'P' + i, t: p.t, note: p.note, at: [PX, 1.0, p.z], from: 0.8 })),
  ]

  Sch.scene({
    id: 'leading',
    length: 2.8,
    warm: 0.45,
    html: `<h2>Leading</h2>
      <p class="lede">A committee chair, fifteen officers, and a hackathon to run.</p>
      <p class="meta">I chair the RiverHacks committee and lead its 15 officers, and I am part of ACM UTD. I like noticing the small fixes in other people’s work, and helping.</p>`,
    steps: [
      'RiverHacks is a hackathon. I chair its committee.',
      'The committee has fifteen officers.',
      'Work goes out from the chair to all fifteen.',
      'And it comes back.',
      'What I bring to a team: an eye for the small fixes in other people’s work.',
      'Three hackathon podiums, each won with a team.',
    ],
    stepAt: [0.1, 0.3, 0.52, 0.68, 0.8],
    legendLabel: 'Podiums',
    legend: [['CareRelay', 0.86], ['Ares', 0.9], ['HeadAI', 0.94]],
    tags,
    floor: [-8.4, 8.6, -5.4, 4.4],
    entry: [CX, Y0 + 0.42, 0],
    exit: [PX, 0, 0],
    camera: (q, phone) => ({
      x: keyed(q, [[0, CX], [0.7, CX], [0.82, 1.5], [1, 3.4]]),
      z: 0,
      az: -28 + 4 * q, el: 24, dist: phone ? 26 : 14.5,
    }),
    draw(q, t) {
      const show = span(q, 0.05, 0.1), spread = span(q, 0.12, 0.28), out = span(q, 0.32, 0.5), back = span(q, 0.52, 0.66), pods = span(q, 0.82, 0.96)
      const lit = k => 0.62 + 0.38 * k
      const beat = live ? 0.5 + 0.5 * Math.sin(t * 3) : 0
      const done = {}

      // officers appear one after another, then fill when the work reaches them
      OFF.forEach(([x, z], i) => {
        const appear = span(spread, i / N * 0.7, i / N * 0.7 + 0.3)
        const reached = span(out, i / N * 0.4, i / N * 0.4 + 0.6)
        if (appear > 0) { edge(OUT[i], lit(reached) * appear); term(x, z, 0.62 + 0.38 * appear, reached) }
        pulse(OUT[i], reached); pulse(BACK[i], span(back, i / N * 0.4, i / N * 0.4 + 0.6), 0.15)
      })
      done.OFF = spread
      done.CHAIR = Math.max(show * 0.5, span(q, 0.66, 0.68))
      if (show > 0) term(CX, 0, 0.62 + 0.38 * show, span(q, 0.66, 0.68))
      if (live && q > 0.68 && q < 0.8) ring(CX, Y0, 0, 0.5 + 0.1 * beat, 0.3, 1, 4)

      // three podiums stand side by side
      PODS.forEach(({ z }, i) => {
        const k = span(pods, i * 0.25, i * 0.25 + 0.5)
        if (k > 0) box(PX - 0.6, 0, z - 0.6, PX + 0.6, 0.7 * eInOut(k), z + 0.6, 0.62 + 0.38 * k, k > 0.99 ? 1 : 0)
        done['P' + i] = k
      })
      return done
    },
  })
})()
