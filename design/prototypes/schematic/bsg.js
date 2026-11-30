// Stop 03: BSG. Its shape is the repository's docker-compose.yml, Caddyfile and rtc-service (github.com/acmutd/bsg).
(() => {
  const { Y0, P3, edge, pulse, chip, term, span, keyed, glint, live } = Sch

  const NODES = [   // id, x, z, kind, label, note
    ['MA', -7.6, 1.6, 'term'], ['MB', -7.6, -0.6, 'term', 'Members'], ['MC', -7.6, -2.8, 'term'],
    ['CAD', -4.4, -0.6, 'chip', 'Caddy'],
    ['EXP', -0.9, 1.4, 'chip', 'Server', 'Express'], ['RTC', -0.9, -2.4, 'chip', 'RTC', 'Go'],
    ['CEN', 2.4, -0.2, 'chip', 'Central', 'Go'],
    ['PG', 5.4, 1.6, 'chip', 'Postgres'], ['RED', 5.4, -2, 'chip', 'Redis'],
    ['WRK', 8.4, -2, 'chip', 'Worker', 'Go'],
  ]
  const E = {
    maCad: P3([-7.6, 1.6], [-6, 1.6], [-6, -0.6], [-4.4, -0.6]), mbCad: P3([-7.6, -0.6], [-4.4, -0.6]), mcCad: P3([-7.6, -2.8], [-6, -2.8], [-6, -0.6], [-4.4, -0.6]),
    cadRtc: P3([-4.4, -0.6], [-2.7, -0.6], [-2.7, -2.4], [-0.9, -2.4]), cadExp: P3([-4.4, -0.6], [-2.7, -0.6], [-2.7, 1.4], [-0.9, 1.4]),
    expCen: P3([-0.9, 1.4], [0.8, 1.4], [0.8, -0.2], [2.4, -0.2]),
    cenPg: P3([2.4, -0.2], [4, -0.2], [4, 1.6], [5.4, 1.6]), cenRed: P3([2.4, -0.2], [4, -0.2], [4, -2], [5.4, -2]),
    cenRtc: P3([2.4, -0.2], [2.4, -0.2, 1.75], [-0.9, -0.2, 1.75], [-0.9, -2.4, 1.75], [-0.9, -2.4]),   // central's own socket to RTC flies over the rest
    redWrk: P3([5.4, -1.72], [8.4, -1.72]), wrkRed: P3([8.4, -2.28], [5.4, -2.28]),
    chat: P3([-7.6, -0.6], [-4.4, -0.6], [-2.7, -0.6], [-2.7, -2.4], [-0.9, -2.4]),
    trunk: P3([-0.9, -2.4], [-0.9, -3.9], [-7, -3.9]),
    fanA: P3([-7, -3.9], [-7, 1.6], [-7.6, 1.6]), fanB: P3([-7, -3.9], [-7, -0.6], [-7.6, -0.6]), fanC: P3([-7, -3.9], [-7, -2.8], [-7.6, -2.8]),
  }
  const tags = NODES.filter(n => n[4]).map(([id, x, z, kind, t, note]) => ({ id, t, note, at: [x, Y0 + (kind === 'chip' ? 0.62 : 0.7), z] }))
  Object.assign(tags[0], { at: [-8.3, Y0, -0.6], ax: '-100%', ay: '-50%' })   // beside its node, clear of the wire from above
  tags.push({ t: '/ws', at: [-2.7, Y0, -1.5], wire: true, ax: '-130%', ay: '-50%' }, { t: 'everyone in the room', at: [-3.9, Y0, -3.9], wire: true, ay: '-60%' },
    { t: 'submission queue', at: [6.9, Y0, -1.72], wire: true, ay: '-120%' })

  Sch.scene({
    id: 'bsg',
    length: 3.6,
    html: `<h2>BSG</h2>
      <p class="lede">Real-time rooms for practising coding interviews together, built with ACM UTD.</p>
      <p class="meta">Built with a team at ACM UTD. Three Go services run the rooms, the live messages and the submissions. An Express server handles sign-in, and the front end is Next.js, shipped as a Chrome extension.</p>
      <a class="go" href="https://github.com/acmutd/bsg" target="_blank" rel="noopener">Open the repository ${Sch.arrow}</a>`,
    steps: [
      'Members of a room connect through Caddy, the one door into the system.',
      'Caddy sends the live socket to RTC and everything else to the Express server.',
      'The server hands room requests to Central, which keeps them in Postgres.',
      'Central also holds its own socket to RTC, so it can speak to a room.',
      'One member sends a message. It goes to RTC, which checks the room, the member and the filter.',
      'RTC sends it to every member of the room at once, the sender included.',
      'A submission goes from Central through a Redis queue to the worker.',
      'The worker sends the verdict back through a second queue.',
    ],
    stepAt: [0.17, 0.31, 0.41, 0.49, 0.61, 0.79, 0.89],
    legendLabel: 'The services',
    legend: [['Caddy', 0.2], ['Server', 0.33], ['Central', 0.43], ['RTC', 0.43], ['Worker', 0.8]],
    tags,
    floor: [-10.4, 10.6, -6.4, 4.2],
    entry: [-7.6, Y0 + 0.42, -0.6],
    exit: [8.4, 0, -2],
    camera: (q, phone) => ({
      x: keyed(q, [[0, -6.4], [0.2, -4.4], [0.33, -0.9], [0.5, -4.4], [0.62, -4.8], [0.78, 3], [0.9, 6], [1, 6.2]]),
      z: keyed(q, [[0, -0.6], [0.33, -0.2], [0.5, -1.6], [0.7, -1.8], [0.8, -1.2], [1, -1.4]]),
      az: -30 + 8 * q, el: 24, dist: phone ? 23 : 14.5,
    }),
    draw(q, t) {
      const a = span(q, 0.07, 0.16), b = span(q, 0.2, 0.3), c = span(q, 0.33, 0.4), d = span(q, 0.43, 0.48)
      const chat = span(q, 0.5, 0.6), fan = span(q, 0.62, 0.78), sub = span(q, 0.8, 0.88), back = span(q, 0.9, 0.97)
      const fanTrunk = span(fan, 0, 0.5), fanBranch = span(fan, 0.5, 1)
      const lit = k => 0.62 + 0.38 * k
      edge(E.maCad, lit(a)); edge(E.mbCad, lit(a)); edge(E.mcCad, lit(a))
      edge(E.cadRtc, lit(b)); edge(E.cadExp, lit(b)); edge(E.expCen, lit(c)); edge(E.cenPg, lit(c)); edge(E.cenRtc, 0.6 + 0.4 * d, d > 0 ? 1 : 0, 1)
      edge(E.trunk, lit(fanTrunk)); edge(E.fanA, lit(fanBranch)); edge(E.fanB, lit(fanBranch)); edge(E.fanC, lit(fanBranch))
      edge(E.cenRed, lit(sub)); edge(E.redWrk, lit(sub)); edge(E.wrkRed, lit(back))
      const done = { MB: span(q, 0.02, 0.07), CAD: span(q, 0.16, 0.2), RTC: span(q, 0.3, 0.33), EXP: span(q, 0.3, 0.33), CEN: span(q, 0.4, 0.43), PG: span(q, 0.4, 0.43), RED: span(q, 0.88, 0.9), WRK: span(q, 0.9, 0.93) }
      done.RTC = Math.max(done.RTC, chat * fan > 0 ? 1 : 0, fan >= 1 ? 1 : 0)
      const beat = live ? 0.5 + 0.5 * Math.sin(t * 5) : 0
      const off = Object.assign({ MA: done.MB, MC: done.MB }, done)
      for (const [id, x, z, kind] of NODES) { const d = off[id] || 0; (kind === 'chip' ? chip : term)(x, z, 0.62 + 0.38 * Math.min(1, d * 3), d, d > 0 && d < 1 ? beat : 0) }
      pulse(E.maCad, a); pulse(E.mbCad, a); pulse(E.mcCad, a); pulse(E.cadRtc, b); pulse(E.cadExp, b); pulse(E.expCen, c); pulse(E.cenPg, c); pulse(E.cenRtc, d, 0.08)
      pulse(E.chat, chat, 0.1); pulse(E.trunk, fanTrunk, 0.1)
      pulse(E.fanA, fanBranch, 0.12); pulse(E.fanB, fanBranch, 0.12); pulse(E.fanC, fanBranch, 0.12)
      pulse(E.cenRed, sub); pulse(E.redWrk, sub); pulse(E.wrkRed, back)
      if (live && fan >= 1 && back <= 0) { glint(-7.6, Y0, 1.6, 3 + beat); glint(-7.6, Y0, -2.8, 3 + beat) }
      return done
    },
  })
})()
