// Stop 04: HeadAI. Shape from the repository README (~/projects/HeadAI/README.md): several language models answer one question,
// Donovan aggregates the answers, and the one nearest the average embedding is returned. The question comes in through the chat box in headai-frontend.
(() => {
  const { Y0, P3, edge, pulse, chip, term, ring, L, box, span, eInOut, eOut, lerp, keyed, live } = Sch

  const MZ = [2.7, 0.9, -0.9, -2.7]   // lanes for the models. The README gives no count, so four is illustrative.
  const INX = -7.8, MX = -5, DX = -1.6, OUTX = 7.8, OUTZ = 0.2
  const BX0 = 1.2, BX1 = 5.2, BY0 = 0.3, BY1 = 2.3, BZ0 = -2, BZ1 = 2   // the embedding space, drawn as a box
  const PTS = [[2.1, 1.4, 1.5], [3.6, 1.9, -1.3], [3.0, Y0, OUTZ], [4.4, 1.1, 1.1]]   // one answer each, placed for the picture
  const AVG = [0, 1, 2].map(i => PTS.reduce((a, p) => a + p[i], 0) / PTS.length)
  const dist = p => Math.hypot(p[0] - AVG[0], p[1] - AVG[1], p[2] - AVG[2])
  const WIN = PTS.reduce((b, p, i) => (dist(p) < dist(PTS[b]) ? i : b), 0)

  const E = {
    inM: MZ.map(z => P3([INX, 0], [-6.4, 0], [-6.4, z], [MX, z])),
    mD: MZ.map(z => P3([MX, z], [-3.4, z], [-3.4, 0], [DX, 0])),
    dBox: P3([DX, 0], [BX0, 0]),
    win: P3([PTS[WIN][0], OUTZ], [BX1, OUTZ], [OUTX, OUTZ]),
  }

  const tags = [
    { id: 'IN', t: 'The question', at: [-8.45, Y0, 0], ax: '-100%', ay: '-50%' },
    ...MZ.map((z, i) => ({ id: 'M' + i, t: 'Model ' + (i + 1), at: [MX, Y0 + 0.62, z] })),
    { id: 'DON', t: 'Donovan', at: [DX, Y0 + 0.62, 0] },
    { t: 'embedding space', at: [(BX0 + BX1) / 2, BY1, BZ0], wire: true, ay: '100%' },
    { id: 'AVG', t: 'the average', at: [AVG[0], AVG[1] + 0.3, AVG[2]], wire: true, from: 0.62 },
    { id: 'NEAR', t: 'nearest', at: [PTS[WIN][0], BY0 - 0.04, PTS[WIN][2]], wire: true, ay: '0%', from: 0.78 },
    { id: 'OUT', t: 'The reply', at: [OUTX, Y0 + 0.7, OUTZ] },
  ]

  Sch.scene({
    id: 'headai',
    length: 3.2,
    html: `<h2>HeadAI</h2>
      <p class="lede">One question goes to several language models. The answer nearest the average comes back.</p>
      <p class="award label">First place, Scale AI hackathon</p>
      <p class="meta">Built with a team, using Donovan to gather the models’ answers. The four models drawn here are an example.</p>
      <a class="go" href="https://github.com/RiyanMak/HeadAI" target="_blank" rel="noopener">Open the repository ${Sch.arrow}</a>`,
    steps: [
      'A question arrives through the chat box.',
      'It goes to several language models at once.',
      'Each model writes its own answer. Donovan collects them.',
      'Each answer becomes a point in embedding space.',
      'Donovan takes the average of the points.',
      'The answer nearest the average is kept. The rest are dropped.',
      'That one answer comes back as the reply.',
    ],
    stepAt: [0.06, 0.16, 0.42, 0.62, 0.78, 0.9],
    tags,
    floor: [-10.4, 9.6, -5, 4],
    entry: [INX, Y0 + 0.42, 0],
    exit: [OUTX, 0, OUTZ],
    camera: (q, phone) => ({
      x: keyed(q, [[0, -6.6], [0.2, -4.6], [0.4, -2.4], [0.55, 1.8], [0.8, 2.9], [0.95, 4.2], [1, 4.5]]),
      z: keyed(q, [[0, 0], [0.5, 0], [0.6, 0.1], [1, 0.1]]),
      y: lerp(0.45, 1.0, span(q, 0.45, 0.6)),
      az: -30 + 8 * q, el: 24, dist: phone ? 23 : 14.5,
    }),
    draw(q, t) {
      const s1 = span(q, 0.06, 0.16), s3 = span(q, 0.3, 0.42), s4 = span(q, 0.46, 0.54)
      const space = span(q, 0.48, 0.56), avg = eInOut(span(q, 0.62, 0.72)), lines = eInOut(span(q, 0.68, 0.78))
      const pick = eInOut(span(q, 0.78, 0.88)), out = span(q, 0.9, 0.97)
      const lit = k => 0.62 + 0.38 * k
      MZ.forEach((_, i) => { edge(E.inM[i], lit(s1)); edge(E.mD[i], lit(s3)) })
      edge(E.dBox, lit(s4)); edge(E.win, lit(out))
      box(BX0, BY0, BZ0, BX1, BY1, BZ1, 0.3 + 0.35 * space)
      // each answer rises from the floor of the space to its place; the models answer in turn
      PTS.forEach((p, i) => {
        const k = eOut(span(q, 0.5 + i * 0.03, 0.58 + i * 0.03))
        if (k <= 0) return
        const y = lerp(BY0, p[1], k), win = i === WIN, fade = win ? 1 : 1 - 0.6 * pick
        L(p[0], BY0, p[2], p[0], y, p[2], 0.4 * fade)
        ring(p[0], y, p[2], 0.14, fade, win && pick > 0.5 ? 1 : 0, 8)
        if (lines > 0) {   // a dashed line from the average to each answer; the nearest one becomes solid and bold
          const x = lerp(AVG[0], p[0], lines), yy = lerp(AVG[1], p[1], lines), z = lerp(AVG[2], p[2], lines)
          if (win && pick > 0) L(AVG[0], AVG[1], AVG[2], x, yy, z, 1, 1, 0, 1)
          else L(AVG[0], AVG[1], AVG[2], x, yy, z, 0.7 * (1 - 0.7 * pick), 0, 1)
        }
      })
      if (avg > 0) {   // the average: a small cross and ring in the accent
        const r = 0.22 * avg
        L(AVG[0] - r, AVG[1], AVG[2], AVG[0] + r, AVG[1], AVG[2], 1, 1); L(AVG[0], AVG[1] - r, AVG[2], AVG[0], AVG[1] + r, AVG[2], 1, 1)
        L(AVG[0], AVG[1], AVG[2] - r, AVG[0], AVG[1], AVG[2] + r, 1, 1); ring(AVG[0], AVG[1], AVG[2], 0.13 * avg, 1, 1, 8)
      }
      const beat = live ? 0.5 + 0.5 * Math.sin(t * 5) : 0
      const done = { IN: span(q, 0.02, 0.08), DON: span(q, 0.42, 0.48), OUT: span(q, 0.93, 0.97), AVG: avg, NEAR: pick }
      MZ.forEach((_, i) => { done['M' + i] = span(q, 0.16 + i * 0.015, 0.28 + i * 0.015) })
      MZ.forEach((z, i) => { const d = done['M' + i]; chip(MX, z, lit(Math.min(1, d * 3)), d, d > 0 && d < 1 ? beat : 0) })
      term(INX, 0, lit(Math.min(1, done.IN * 3)), done.IN)
      chip(DX, 0, lit(Math.min(1, done.DON * 3)), done.DON, done.DON > 0 && done.DON < 1 ? beat : 0)
      term(OUTX, OUTZ, lit(Math.min(1, done.OUT * 3)), done.OUT)
      MZ.forEach((_, i) => { pulse(E.inM[i], s1); pulse(E.mD[i], s3) })
      pulse(E.dBox, s4); pulse(E.win, out)
      return done
    },
  })
})()
