// Stop 07: Off duty. Five empty frames on stems, joined by one wire. Nothing here is real material yet: every frame is a placeholder.
(() => {
  const { Y0, P3, edge, pulse, term, L, ring, box, span, eOut, lerp, keyed } = Sch

  const FRAMES = [   // id, x, z, label, what will hang there
    ['FRI', -6.4, 0.6, 'Friends', 'photo'],
    ['MUS', -3.2, -0.6, 'Music', 'song'],
    ['CAF', 0, 0.6, 'Matcha and coffee', 'photo'],
    ['FOO', 3.2, -0.6, 'Food', 'photo'],
    ['TRI', 6.4, 0.6, 'Trips', 'photo'],
  ]
  const FY0 = Y0 + 0.4, FY1 = Y0 + 1.6, HALF = 0.8   // frame bottom, frame top, half width
  const mid = (a, b) => (a + b) / 2
  const pts = []
  FRAMES.forEach(([, x, z], i) => {
    if (i) { const [, px, pz] = FRAMES[i - 1], m = mid(px, x); pts.push([m, pz], [m, z]) } else pts.push([x, z])
    pts.push([x, z])
  })
  const WIRE = P3(...pts)
  const SEG = FRAMES.map((_, i) => P3(...(i ? [[FRAMES[i - 1][1], FRAMES[i - 1][2]], [mid(FRAMES[i - 1][1], FRAMES[i][1]), FRAMES[i - 1][2]], [mid(FRAMES[i - 1][1], FRAMES[i][1]), FRAMES[i][2]], [FRAMES[i][1], FRAMES[i][2]]] : [[FRAMES[0][1], FRAMES[0][2]], [FRAMES[0][1] + 0.01, FRAMES[0][2]]])))

  const tags = FRAMES.map(([id, x, z, t]) => ({ id, t, note: 'Placeholder', at: [x, FY1 + 0.12, z] }))
  Object.assign(tags[0], { at: [FRAMES[0][1] - 0.7, Y0, FRAMES[0][2]], ax: '-100%', ay: '-50%' })

  const START = [0.04, 0.22, 0.4, 0.58, 0.76]
  const LEN = 0.14

  Sch.scene({
    id: 'offduty',
    length: 2.6,
    warm: 0.5,
    html: `<h2>Off duty</h2>
      <p class="lede">Outside code: friends, music, matcha, coffee, food and trips.</p>
      <p class="meta">Five empty frames, waiting for the photos and songs. Placeholder until I add them.</p>`,
    steps: [
      'Friends come first.',
      'Music, Indian music most of all. A song will go here.',
      'Matcha and coffee. I like trying new places.',
      'Food, the same way: new places to try.',
      'Trips. Photos from travelling will hang here.',
      'Every frame is a placeholder for now.',
    ],
    stepAt: [0.18, 0.36, 0.54, 0.72, 0.9],
    tags,
    floor: [-9, 9, -4, 3],
    entry: [-6.4, Y0 + 0.42, 0.6],
    exit: [6.4, 0, 0.6],
    camera: (q, phone) => ({
      x: keyed(q, [[0, -5.6], [0.22, -3.8], [0.4, -0.6], [0.58, 2.4], [0.76, 5.2], [1, 5.6]]) - (phone ? 0.9 : 0),
      z: 0,
      az: -26 + 4 * q, el: 22, dist: phone ? 23 : 14.5,
    }),
    draw(q) {
      const out = {}
      FRAMES.forEach(([id, x, z, , kind], i) => {
        const a = START[i], w = span(q, a - 0.1, a), d = span(q, a, a + LEN), g = eOut(d)
        if (i) edge(SEG[i], 0.62 + 0.38 * w, 0)
        term(x, z, 0.62 + 0.38 * Math.min(1, w * 3), w >= 1 ? 1 : 0)
        L(x, Y0 + 0.42, z, x, FY0, z, 0.62 * Math.min(1, w * 2))   // stem up to the frame
        if (d > 0) {
          const top = lerp(FY0, FY1, g), al = 0.62 + 0.38 * d
          box(x - HALF, FY0, z - 0.02, x + HALF, top, z + 0.02, al, 0, 0, 1)
          box(x - HALF + 0.14, FY0 + 0.14, z - 0.02, x + HALF - 0.14, lerp(FY0 + 0.14, FY1 - 0.14, g), z + 0.02, 0.45 * d, 0, 1)   // inner mat, dashed
          if (d >= 1) {   // what will hang here: a flat line for a song, a small ring for a photo
            const cy = mid(FY0, FY1)
            if (kind === 'song') L(x - 0.45, cy, z, x + 0.45, cy, z, 0.5, 0, 1)
            else ring(x, cy, z, 0.18, 0.5, 0, 8)
          }
        }
        out[id] = d
      })
      pulse(WIRE, span(q, 0.02, 0.88), 0.1)
      return out
    },
  })
})()
