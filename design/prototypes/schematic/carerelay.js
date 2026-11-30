// Stop 01: CareRelay. Its shape is the orchestration graph in the project's README (~/projects/AgenticAIHackathonAWS/README.md).
// This file is the reference for every other stop: same contract, same drawing vocabulary. SCENE_RULES.md explains both.
(() => {
  const { Y0, P3, edge, pulse, chip, term, ring, L, Ls, span, eInOut, lerp, keyed, RAD, glint, live } = Sch

  // Agents are chips; inputs, outputs and people are rings. x runs along the flow, z separates lanes that run side by side.
  const NODES = [   // id, x, z, kind, label, note
    ['IN', -7.8, 0, 'term', 'One patient’s case'],
    ['LAB', -4.6, 2.3, 'chip', 'Lab'], ['RAD', -4.6, 0, 'chip', 'Radiology'], ['HIS', -4.6, -2.3, 'chip', 'History', 'my part'],
    ['SUM', -1.3, 0, 'chip', 'Summarize'],
    ['WEL', 2, 1.9, 'chip', 'Wellness'], ['NXT', 2, -1.2, 'chip', 'Next Steps'], ['INS', 2, -4, 'chip', 'Insurance'],
    ['OUT', 5.9, -1.2, 'term', 'Proposed follow-ups'], ['PAT', 8.2, 0.35, 'term', 'Result for the patient'],
  ]
  // Wires run square to each other in the plane of the nodes. P3 takes [x, z] points (an optional third value lifts a point off the plane).
  const E = {
    inLab: P3([-7.8, 0], [-6.2, 0], [-6.2, 2.3], [-4.6, 2.3]), inRad: P3([-7.8, 0], [-4.6, 0]), inHis: P3([-7.8, 0], [-6.2, 0], [-6.2, -2.3], [-4.6, -2.3]),
    labSum: P3([-4.6, 2.3], [-2.9, 2.3], [-2.9, 0], [-1.3, 0]), radSum: P3([-4.6, 0], [-1.3, 0]), hisSum: P3([-4.6, -2.3], [-2.9, -2.3], [-2.9, 0], [-1.3, 0]),
    sumWel: P3([-1.3, 0], [0.3, 0], [0.3, 1.9], [2, 1.9]), sumNxt: P3([-1.3, 0], [0.3, 0], [0.3, -1.2], [2, -1.2]),
    nxtIns: P3([2.28, -1.2], [2.28, -4]), insNxt: P3([1.72, -4], [1.72, -1.2]),
    nxtGate: P3([2, -1.2], [4.2, -1.2]), gateOut: P3([4.2, -1.2], [5.9, -1.2]),
    outPat: P3([5.9, -1.2], [7, -1.2], [7, 0.35], [8.2, 0.35]), welPat: P3([2, 1.9], [7, 1.9], [7, 0.35], [8.2, 0.35]),
    hisWel: P3([-4.6, -2.3], [-4.6, -2.3, 1.75], [2, -2.3, 1.75], [2, 1.9, 1.75], [2, 1.9]),   // the side channel flies over the rest
  }
  const tags = NODES.map(([id, x, z, kind, t, note]) => ({ id, t, note, at: [x, Y0 + (kind === 'chip' ? 0.62 : 0.7), z] }))
  Object.assign(tags[0], { at: [-8.45, Y0, 0], ax: '-100%', ay: '-50%' })   // the first label sits beside its node, clear of the wire that arrives from above
  tags.push({ t: 'allergies, current meds, diet', at: [-1.3, 2.02, -2.3], wire: true, ay: '-50%' }, { t: 'a person confirms', at: [4.55, Y0 - 0.28, -1.2], wire: true, ay: '0%' })

  Sch.scene({
    id: 'carerelay',
    length: 4.4,
    html: `<h2>CareRelay</h2>
      <p class="lede">Seven AI agents hand one patient’s case from lab report to booked follow-up.</p>
      <p class="award label">First overall, AWS Austin Agentic AI Hackathon</p>
      <p class="meta">Built with a team on Amazon Bedrock, AgentCore and Strands Agents. My part: the History agent, the AWS infrastructure and the patient portal. A prototype on synthetic data, not a clinical system.</p>
      <a class="go" href="https://github.com/RiyanMak/AWSAgenticHackathon" target="_blank" rel="noopener">Open the repository ${Sch.arrow}</a>`,
    steps: [
      'One patient’s case arrives: a lab PDF, an X-ray, a medical history and an insurance card.',
      'Lab, Radiology and History read it in parallel.',
      'Summarize merges the three and keeps a ledger of anything incidental.',
      'It fans out again. Wellness covers the wait, Next Steps looks for specialists.',
      'Next Steps and Insurance trade proposals until the specialists are in network.',
      'The proposed follow-ups wait. Nothing is booked until a person confirms.',
      'One result goes back to the patient.',
    ],
    stepAt: [0.08, 0.27, 0.44, 0.56, 0.75, 0.88],
    legendLabel: 'The seven agents',
    legend: [['Lab', 0.27], ['Radiology', 0.27], ['History', 0.27], ['Summarize', 0.44], ['Wellness', 0.6], ['Next Steps', 0.75], ['Insurance', 0.75]],
    tags,
    floor: [-10.4, 11.2, -6.4, 5.2],
    entry: [-7.8, Y0 + 0.42, 0],
    exit: [8.2, 0, 0.35],
    // The camera follows the case from left to right, pausing at each stage.
    camera: (q, phone) => ({
      x: keyed(q, [[0, -6.7], [0.2, -4.9], [0.38, -1.9], [0.56, 1.3], [0.75, 2.5], [0.92, 5.7], [1, 6.5]]),
      z: keyed(q, [[0, 0], [0.44, 0], [0.6, -1.4], [0.78, -1.4], [0.95, -0.2], [1, -0.2]]),
      az: -30 + 8 * q, el: 24, dist: phone ? 23 : 14.5,
    }),
    draw(q, t) {
      const s1 = span(q, 0.08, 0.2), s2 = span(q, 0.27, 0.38), s3 = span(q, 0.44, 0.55), fly = span(q, 0.3, 0.52), s4 = span(q, 0.6, 0.8)
      const loop = span(q, 0.56, 0.75) * 4, g1 = span(q, 0.75, 0.81), shut = eInOut(span(q, 0.82, 0.88)), g2 = span(q, 0.88, 0.92), s5 = span(q, 0.92, 0.97)
      const lit = k => 0.62 + 0.38 * k   // a wire brightens once work has passed along it
      edge(E.inLab, lit(s1)); edge(E.inRad, lit(s1)); edge(E.inHis, lit(s1))
      edge(E.labSum, lit(s2)); edge(E.radSum, lit(s2)); edge(E.hisSum, lit(s2))
      edge(E.sumWel, lit(s3)); edge(E.sumNxt, lit(s3))
      edge(E.nxtIns, lit(Math.min(1, loop))); edge(E.insNxt, lit(Math.min(1, loop / 2)))
      edge(E.nxtGate, lit(g1)); edge(E.outPat, lit(s5)); edge(E.welPat, lit(s4)); edge(E.hisWel, 0.6, 0, 1)
      // the last step is a switch that only a person closes
      Ls(4.9, Y0, -1.2, 5.9, Y0, -1.2, lit(g2)); ring(4.2, Y0, -1.2, 0.07, 1, shut > 0.5 ? 1 : 0, 12); ring(4.9, Y0, -1.2, 0.07, 1, shut > 0.99 ? 1 : 0, 12)
      const th = lerp(34, 0, shut) * RAD; L(4.2, Y0, -1.2, 4.2 + Math.cos(th) * 0.7, Y0 + Math.sin(th) * 0.7, -1.2, 1, shut > 0.99 ? 1 : 0, 0, 1)
      const done = { IN: span(q, 0.02, 0.08), LAB: span(q, 0.2, 0.27), RAD: span(q, 0.2, 0.27), HIS: span(q, 0.2, 0.27), SUM: span(q, 0.38, 0.44), WEL: span(q, 0.55, 0.6), NXT: Math.min(1, loop * 0.9 + span(q, 0.55, 0.56) * 0.1), INS: Math.min(1, Math.max(0, loop - 1)), OUT: span(q, 0.9, 0.93), PAT: Math.max(s4 >= 1 ? 0.5 : 0, s5 >= 1 ? 1 : 0) }
      const beat = live ? 0.5 + 0.5 * Math.sin(t * 5) : 0
      for (const [id, x, z, kind] of NODES) { const d = done[id]; (kind === 'chip' ? chip : term)(x, z, 0.62 + 0.38 * Math.min(1, d * 3), d, d > 0 && d < 1 ? beat : 0) }
      pulse(E.inLab, s1); pulse(E.inRad, s1); pulse(E.inHis, s1); pulse(E.labSum, s2); pulse(E.radSum, s2); pulse(E.hisSum, s2)
      pulse(E.sumWel, s3); pulse(E.sumNxt, s3); pulse(E.hisWel, fly, 0.06); pulse(E.welPat, s4, 0.08)
      if (loop > 0 && loop < 4) pulse(Math.floor(loop) % 2 ? E.insNxt : E.nxtIns, loop % 1, 0.3)
      pulse(E.nxtGate, g1, 0.2); pulse(E.gateOut, g2, 0.25); pulse(E.outPat, s5)
      if (live && g1 >= 1 && g2 <= 0) glint(4.2, Y0, -1.2, 3 + beat)   // the case waits at the open switch
      return done   // lights the labels whose id matches
    },
  })
})()
