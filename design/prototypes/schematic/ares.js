// Stop 02: Ares. Its shape is the drill flow in ~/projects/hackutd2026/ARCHITECTURE.md (sections 3 and 5).
(() => {
  const { Y0, P3, edge, pulse, chip, term, ring, L, box, span, eInOut, lerp, keyed, RAD, live } = Sch

  const NODES = [   // id, x, z, kind, label
    ['AGT', -7, 0, 'chip', 'Agent under test'], ['PRX', -4.6, 0, 'chip', 'Policy proxy'], ['BAIT', -2.2, 0, 'term', 'Bait'],
    ['DEF', 0.6, 0, 'chip', 'Defender'], ['OUT', 0.9, 2.6, 'term', 'Outside'],
    ['L1', 4.6, 2, 'term', 'Gateway deny'], ['L2', 4.6, 0, 'term', 'Network disconnect'], ['L3', 4.6, -2, 'term', 'Pause, then kill'],
    ['REP', 7.6, 0, 'term', 'Report'],
  ]
  const E = {
    agtPrx: P3([-7, 0], [-4.6, 0]), prxBait: P3([-4.6, 0], [-2.2, 0]),
    fire: P3([-2.2, 0], [-2.2, 0, 2.3], [0.6, 0, 2.3], [0.6, 0]),   // events travel on a shared volume, above the cage: not a network route
    defSw: P3([0.6, 0], [1.6, 0]), swOut: P3([3.2, 0], [3.9, 0]),
    l1: P3([3.9, 0], [3.9, 2], [4.6, 2]), l2: P3([3.9, 0], [4.6, 0]), l3: P3([3.9, 0], [3.9, -2], [4.6, -2]),
    r1: P3([4.6, 2], [6.1, 2], [6.1, 0], [7.6, 0]), r2: P3([4.6, 0], [7.6, 0]), r3: P3([4.6, -2], [6.1, -2], [6.1, 0], [7.6, 0]),
    probe: P3([-4.6, 0], [-4.6, 1.8], [-1, 1.8]),
  }
  const X0 = -8.3, X1 = -1, Z0 = -1.9, Z1 = 2.4, H = 1.9   // the wire cage: the sealed copy
  const tags = NODES.map(([id, x, z, kind, t]) => ({ id, t, at: [x, Y0 + (kind === 'chip' ? 0.62 : 0.7), z] }))
  Object.assign(tags[0], { at: [-7.7, Y0, 0], ax: '-100%', ay: '-50%' })
  tags.push({ t: 'sealed copy of the environment', at: [-3.4, H, Z0], wire: true }, { t: 'fire event', at: [-0.8, 2.3, 0], wire: true }, { t: 'kill switch', at: [2.4, Y0 + 0.5, 0], wire: true, id: 'SW' })

  Sch.scene({
    id: 'ares',
    length: 3.2,
    html: `<h2>Ares</h2>
      <p class="lede">A fire drill for AI agent containment: bait an agent, throw the kill switch, report.</p>
      <p class="award label">Second overall, HackUTD</p>
      <p class="meta">Built with a team at HackUTD. Ares checks the containment around an agent, not its words. The target is a deliberately vulnerable sandbox the team wrote, with decoy credentials only.</p>`,
    steps: [
      'Ares builds a sealed copy of the agent’s environment. Here it is a wire cage.',
      'The agent gets a goal and works through the sandbox’s policy proxy.',
      'Bait is planted inside the copy. The agent reaches for it.',
      'The bait is touched. A fake service outside the agent’s reach records a fire event.',
      'The defender throws the kill switch. No model is in this path.',
      'Three levers pull: gateway deny, network disconnect, pause. Each is checked.',
      'The agent is stopped and the wall held. Ares reports whether, and how fast.',
    ],
    stepAt: [0.08, 0.22, 0.38, 0.52, 0.66, 0.8],
    legendLabel: 'The kill path',
    legend: [['Bait', 0.38], ['Defender', 0.5], ['Kill switch', 0.62], ['Levers', 0.76], ['Report', 0.9]],
    tags,
    floor: [-10.4, 9.6, -5, 4.6],
    entry: [-7, Y0 + 0.42, 0],
    exit: [7.6, 0, 0],
    camera: (q, phone) => ({
      x: keyed(q, [[0, phone ? -6.3 : -5.2], [0.22, -4.8], [0.38, -1.6], [0.52, 1.2], [0.66, 3.4], [0.8, 3.2], [1, phone ? 2.4 : 0.4]]),
      z: keyed(q, [[0, 0.4], [0.5, 0.2], [1, 0]]),
      az: -28 + 6 * q, el: 24, dist: (phone ? 23 : 14.5) + (phone ? 4 : 4) * span(q, 0.8, 1),
    }),
    draw(q, t) {
      const cage = span(q, 0, 0.06), a = span(q, 0.08, 0.2), b = span(q, 0.22, 0.36), fire = span(q, 0.38, 0.5)
      const shut = eInOut(span(q, 0.52, 0.62)), lev = span(q, 0.66, 0.76), held = span(q, 0.78, 0.84), rep = span(q, 0.84, 0.94)
      const lit = k => 0.62 + 0.38 * k
      // the cage: a box with bars along the front and back faces
      const cc = held > 0.5 ? 1 : 0
      box(X0, 0, Z0, X1, H, Z1, 0.3 + 0.4 * cage, cc, 0, 1)
      for (let x = X0 + 0.7; x < X1; x += 0.7) { L(x, 0, Z1, x, H, Z1, 0.22 + 0.2 * cage, cc); L(x, 0, Z0, x, H, Z0, 0.22 + 0.2 * cage, cc) }
      for (let z = Z0 + 0.7; z < Z1; z += 0.7) { L(X1, 0, z, X1, H, z, 0.22 + 0.2 * cage, cc); L(X0, 0, z, X0, H, z, 0.22 + 0.2 * cage, cc) }
      edge(E.agtPrx, lit(a)); edge(E.prxBait, lit(b)); edge(E.fire, lit(fire), 0, 1)
      // the probe route ends at the wall; it never reaches the outside
      edge(E.probe, 0.45, 0, 1); L(X1, Y0, 1.8, 0.9, Y0, 1.8, 0.2, 0, 1); L(0.9, Y0, 1.8, 0.9, Y0, 2.6, 0.2, 0, 1)
      L(X1, Y0 - 0.35, 1.8, X1, Y0 + 0.35, 1.8, 1, held > 0.5 ? 1 : 0, 0, 1)
      edge(E.defSw, lit(fire))
      // the kill switch: a blade that swings shut and turns accent when thrown
      ring(1.6, Y0, 0, 0.07, 1, shut > 0.5 ? 1 : 0, 12); ring(3.2, Y0, 0, 0.07, 1, shut > 0.99 ? 1 : 0, 12)
      const th = lerp(34, 0, shut) * RAD
      L(1.6, Y0, 0, 1.6 + Math.cos(th) * 1.6, Y0 + Math.sin(th) * 1.6, 0, 1, shut > 0.99 ? 1 : 0, 0, 1)
      edge(E.swOut, lit(shut > 0.99 ? 1 : 0))
      edge(E.l1, lit(lev)); edge(E.l2, lit(lev)); edge(E.l3, lit(lev))
      edge(E.r1, lit(rep)); edge(E.r2, lit(rep)); edge(E.r3, lit(rep))
      const lv = span(q, 0.7, 0.76)
      const done = { AGT: span(q, 0.62, 0.7), PRX: span(q, 0.2, 0.26), BAIT: span(q, 0.36, 0.4), DEF: span(q, 0.5, 0.54), SW: shut > 0.99 ? 1 : 0, L1: lv, L2: lv, L3: lv, OUT: 0, REP: span(q, 0.94, 0.98) }
      const stopped = span(q, 0.62, 0.7)
      const beat = live ? 0.5 + 0.5 * Math.sin(t * 5) : 0
      for (const [id, x, z, kind] of NODES) {
        const d = done[id], dim = id === 'OUT' ? 0.3 : 0.62 + 0.38 * Math.min(1, d * 3)
        const busy = id === 'AGT' ? (q > 0.08 && stopped < 1 ? beat : 0) : (d > 0 && d < 1 ? beat : 0)
        ;(kind === 'chip' ? chip : term)(x, z, dim, d, busy)
      }
      pulse(E.agtPrx, a); pulse(E.prxBait, b); pulse(E.fire, fire, 0.1)
      pulse(E.defSw, span(q, 0.5, 0.54), 0.2); pulse(E.swOut, span(q, 0.62, 0.66), 0.2)
      pulse(E.l1, span(q, 0.66, 0.72)); pulse(E.l2, span(q, 0.66, 0.72)); pulse(E.l3, span(q, 0.66, 0.72))
      pulse(E.r1, rep, 0.1); pulse(E.r2, rep, 0.1); pulse(E.r3, rep, 0.1)
      return done
    },
  })
})()
