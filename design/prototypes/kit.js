// Prototype kit: one spring, one phone, and the facts every world shares. Throwaway.
// Adding an app to the phone is adding one object to Kit.apps.
const Kit = (() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`

  // A damped spring on one number. Things overshoot once and settle, everywhere.
  function spring({ value = 0, stiffness = 170, damping = 18, precision = 0.001, onUpdate, onRest }) {
    let x = value, v = 0, target = value, raf = 0, last = 0
    const tick = now => {
      const dt = Math.min(0.034, (now - last) / 1000); last = now
      for (let i = 0; i < 4; i++) { v += (-stiffness * (x - target) - damping * v) * dt / 4; x += v * dt / 4 }
      if (Math.abs(v) < precision * 10 && Math.abs(x - target) < precision) { x = target; v = 0; raf = 0; onUpdate(x, 0); onRest?.(x); return }
      onUpdate(x, v); raf = requestAnimationFrame(tick)
    }
    const run = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick) } }
    return {
      get value() { return x }, get target() { return target },
      set(t) { target = t; if (reduce) { x = t; v = 0; onUpdate(x, 0); onRest?.(x) } else run() },
      jump(t) { x = target = t; v = 0; onUpdate(x, 0) },
      kick(dv) { if (!reduce) { v += dv; run() } },
    }
  }

  // Confirmed facts only. Anything Riyan has not supplied yet is a labelled placeholder.
  const me = {
    name: 'Riyan Maknojia',
    role: 'CS student at UT Dallas, building across AI Agents, Full Stack and Architecting Solutions.',
    email: 'riyanmak123@gmail.com',
    github: 'https://github.com/RiyanMak',
    linkedin: 'https://www.linkedin.com/in/riyan-maknojia/',
    resume: 'https://riyanmaknojia.com/resume.pdf',
    work: [
      { id: 'carerelay', name: 'CareRelay', line: 'Seven AI agents hand one patient’s case from lab report to booked follow-up.', tag: 'First overall · AWS Austin Agentic AI Hackathon', href: 'https://github.com/RiyanMak/AWSAgenticHackathon' },
      { id: 'bsg', name: 'BSG', line: 'Real-time rooms for practising coding interviews together, built with ACM UTD.', href: 'https://github.com/acmutd/bsg' },
      { id: 'yolo', name: 'YOLO', line: 'Research on describing a scene to people who cannot see it.', href: 'https://github.com/anishalle/YOLO' },
      { id: 'headai', name: 'HeadAI', line: 'Routes one question to specialist models and merges their answers.', tag: 'First place · Scale AI hackathon', href: 'https://github.com/RiyanMak/HeadAI' },
    ],
  }

  const todo = text => `<p class="ph-todo">Placeholder. ${text}</p>`
  const apps = [
    {
      id: 'work', name: 'Work', tone: '#2b7bb9',
      icon: svg('<path d="M3 8h18v11H3z"/><path d="M9 8V5h6v3M3 13h18"/>'),
      render(el) {
        el.innerHTML = me.work.map(w => `<a class="ph-row" href="${w.href}" target="_blank" rel="noopener"><strong>${w.name}</strong><span>${w.line}</span>${w.tag ? `<em>${w.tag}</em>` : ''}</a>`).join('')
      },
    },
    {
      id: 'contact', name: 'Contact', tone: '#1c7c4a',
      icon: svg('<path d="M21 4 3 11l7 2.5L12.5 21z"/><path d="m10 13.5 5-4.5"/>'),
      render(el) {
        el.innerHTML = `<div class="ph-copy"><code>${me.email}</code><button type="button">Copy</button></div>
          <a class="ph-row" href="${me.linkedin}" target="_blank" rel="noopener"><strong>LinkedIn</strong><span>linkedin.com/in/riyan-maknojia</span></a>
          <a class="ph-row" href="${me.github}" target="_blank" rel="noopener"><strong>GitHub</strong><span>github.com/RiyanMak</span></a>
          <a class="ph-row" href="${me.resume}" target="_blank" rel="noopener"><strong>Résumé</strong><span>One page, PDF</span></a>`
        const btn = el.querySelector('button')
        btn.onclick = () => navigator.clipboard.writeText(me.email).then(() => { btn.textContent = 'Copied' }, () => getSelection().selectAllChildren(el.querySelector('code')))
      },
    },
    {
      id: 'music', name: 'Music', tone: '#c2341f',
      icon: svg('<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>'),
      render(el) {
        el.innerHTML = todo('Riyan’s on-repeat list goes here once the songs arrive.') +
          [1, 2, 3, 4].map(n => `<div class="ph-row"><strong>Track ${n}</strong><span>Waiting on Riyan</span></div>`).join('')
      },
    },
    {
      id: 'photos', name: 'Photos', tone: '#f2c230', glyph: '#151617',
      icon: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 16 5-5 4 4 3-3 6 6"/><circle cx="15.5" cy="9.5" r="1.5"/>'),
      render(el) {
        el.innerHTML = todo('Riyan’s own photos replace these tiles.') +
          `<div class="ph-tiles">${['travel', 'dinner', 'matcha', 'friends', 'travel', 'dinner'].map(t => `<div>${t}</div>`).join('')}</div>`
      },
    },
    {
      id: 'places', name: 'Places', tone: '#a1238a',
      icon: svg('<path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'),
      render(el) {
        el.innerHTML = todo('Named spots, once Riyan sends them.') +
          ['A matcha spot', 'A food spot', 'Somewhere travelled'].map(t => `<div class="ph-row"><strong>${t}</strong><span>Waiting on Riyan</span></div>`).join('')
      },
    },
  ]

  // The phone lies in a slot the world provides, and comes to your hand when picked.
  function mountPhone(slot, opts = {}) {
    const list = opts.apps || apps
    const cs = getComputedStyle(slot)
    const s = parseFloat(cs.getPropertyValue('--ph-s')) || 0.3
    const rx = parseFloat(cs.getPropertyValue('--ph-rx')) || 0
    const rz = parseFloat(cs.getPropertyValue('--ph-rz')) || 0
    slot.innerHTML = `<div class="ph-tilt"><div class="ph"><div class="ph-screen">
        <div class="ph-island"></div>
        <div class="ph-status"><span data-time></span><span>5G</span></div>
        <div class="ph-lock"><div class="ph-date" data-date></div><div class="ph-clock" data-time></div>
          <div class="ph-note"><b>Riyan <span>now</span></b>Pick it up. Have a look around.</div></div>
        <div class="ph-os" inert>
          <div class="ph-home">${list.map(a => `<button class="ph-icon" type="button" data-app="${a.id}"><i style="--tone:${a.tone};--glyph:${a.glyph || '#fff'}">${a.icon}</i>${a.name}</button>`).join('')}</div>
          <section class="ph-app" hidden><div class="ph-bar"><button type="button" data-back aria-label="Back to the home screen">${svg('<path d="m14 6-6 6 6 6"/>')}</button><h2></h2></div><div class="ph-body"></div></section>
          <button class="ph-homebar" type="button" aria-label="Home"></button>
        </div>
      </div></div></div><button class="ph-pick" type="button">Pick up Riyan’s phone</button>`
    const $ = q => slot.querySelector(q)
    const tilt = $('.ph-tilt'), ph = $('.ph'), pick = $('.ph-pick'), lock = $('.ph-lock'), os = $('.ph-os')
    const screen = $('.ph-screen'), view = $('.ph-app'), title = $('.ph-app h2'), body = $('.ph-body'), back = $('[data-back]')
    const layer = Object.assign(document.createElement('div'), { className: 'ph-layer', hidden: true, innerHTML: '<div class="ph-scrim"></div><button class="ph-put" type="button">Put the phone down</button>' })
    document.body.append(layer)
    const scrim = layer.firstChild, put = layer.lastChild

    const clock = () => {
      const d = new Date()
      const t = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).replace(/\s?[ap]\.?m\.?/i, '')
      ph.querySelectorAll('[data-time]').forEach(n => { n.textContent = t })
      $('[data-date]').textContent = d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })
    }
    clock(); setInterval(clock, 20000)

    let held = false, from = { x: 0, y: 0 }, fit = 1, tx = 0, ty = 0, vx = 0, vy = 0, grab = null, current = null
    function draw() {
      const v = p.value, k = 1 - v
      ph.style.transform = `translate(-50%,-50%) translate3d(${from.x * k + tx}px,${from.y * k + ty}px,0) perspective(1100px) rotateX(${rx * k - clamp(vy * 0.012, -12, 12)}deg) rotateY(${clamp(vx * 0.012, -12, 12)}deg) rotateZ(${rz * k}deg) scale(${s + (fit - s) * v})`
      scrim.style.opacity = clamp(v)
      lock.style.opacity = clamp(1 - v * 2.2); os.style.opacity = clamp(v * 2.2 - 1.1)
    }
    const p = spring({ stiffness: 150, damping: 15, onUpdate: () => held && draw(), onRest: v => { if (v === 0 && held) rest() } })
    const dx = spring({ stiffness: 230, damping: 17, precision: 0.05, onUpdate: (x, v) => { tx = x; vx = v; held && draw() } })
    const dy = spring({ stiffness: 230, damping: 17, precision: 0.05, onUpdate: (y, v) => { ty = y; vy = v; held && draw() } })
    const centre = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2 - innerWidth / 2, y: r.top + r.height / 2 - innerHeight / 2 } }

    function pickUp() {
      if (held) return
      from = centre(ph); fit = Math.min(1, (innerHeight - 76) / 660, (innerWidth - 20) / 320)
      held = true; layer.hidden = false; layer.insertBefore(ph, put); ph.classList.add('is-held')
      ph.setAttribute('role', 'dialog'); ph.setAttribute('aria-modal', 'true'); ph.setAttribute('aria-label', 'Riyan’s phone')
      os.inert = false; pick.hidden = true
      p.jump(0); p.set(1)
      os.querySelector('.ph-icon').focus({ preventScroll: true })
      opts.onPick?.()
    }
    function putDown() {
      if (!held || p.target === 0) return
      closeApp(true); from = centre(slot); dx.set(0); dy.set(0); p.set(0)
    }
    function rest() {
      held = false; tilt.append(ph); ph.classList.remove('is-held'); ph.removeAttribute('style')
      ;['role', 'aria-modal', 'aria-label'].forEach(a => ph.removeAttribute(a))
      lock.removeAttribute('style'); os.removeAttribute('style'); os.inert = true
      layer.hidden = true; pick.hidden = false; pick.focus({ preventScroll: true })
      opts.onPut?.()
    }

    // Apps grow out of their icon and shrink back into it.
    const grow = spring({ stiffness: 260, damping: 22, onUpdate: v => { view.style.transform = `scale(${v})`; view.style.opacity = clamp(v * 1.6 - 0.3) }, onRest: v => { if (v < 0.5) { view.hidden = true; os.classList.remove('app-open') } } })
    function openApp(app, btn) {
      const r = btn.querySelector('i').getBoundingClientRect(), sr = screen.getBoundingClientRect()
      view.style.transformOrigin = `${(r.left + r.width / 2 - sr.left) / sr.width * 100}% ${(r.top + r.height / 2 - sr.top) / sr.height * 100}%`
      title.textContent = app.name; body.innerHTML = ''; app.render(body)
      view.hidden = false; os.classList.add('app-open'); current = app
      grow.jump(0.15); grow.set(1); back.focus({ preventScroll: true })
    }
    function closeApp(now) {
      if (!current) return
      const id = current.id; current = null
      if (now) { grow.jump(0.15); view.hidden = true; os.classList.remove('app-open') } else { grow.set(0.15); os.querySelector(`[data-app="${id}"]`).focus({ preventScroll: true }) }
    }

    pick.onclick = pickUp; put.onclick = putDown; scrim.onclick = putDown; back.onclick = () => closeApp()
    $('.ph-homebar').onclick = () => (current ? closeApp() : putDown())
    $('.ph-home').onclick = e => { const b = e.target.closest('.ph-icon'); if (b) openApp(list.find(a => a.id === b.dataset.app), b) }
    addEventListener('keydown', e => {
      if (!held) return
      if (e.key === 'Escape') { e.preventDefault(); current ? closeApp() : putDown() }
      if (e.key === 'Tab') {   // keep focus inside the phone while it is in your hand
        const f = [...ph.querySelectorAll('button, a[href]'), put].filter(n => n.offsetParent && !n.closest('[hidden], [inert]') && (!current || !n.closest('.ph-home')))
        const i = f.indexOf(document.activeElement), n = f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length]
        e.preventDefault(); n.focus({ preventScroll: true })
      }
    })

    // In your hand it can be dragged and flicked. It comes back, or goes down if you throw it far.
    ph.addEventListener('pointerdown', e => {
      if (!held || e.target.closest('button, a, .ph-body')) return
      grab = { x: e.clientX - tx, y: e.clientY - ty, lx: e.clientX, ly: e.clientY, t: e.timeStamp, vx: 0, vy: 0 }
      ph.setPointerCapture(e.pointerId)
    })
    ph.addEventListener('pointermove', e => {
      if (!grab) return
      const dt = Math.max(1, e.timeStamp - grab.t)
      grab.vx = (e.clientX - grab.lx) / dt * 1000; grab.vy = (e.clientY - grab.ly) / dt * 1000
      grab.lx = e.clientX; grab.ly = e.clientY; grab.t = e.timeStamp
      vx = grab.vx; vy = grab.vy; dx.jump(e.clientX - grab.x); dy.jump(e.clientY - grab.y)
    })
    const drop = () => {
      if (!grab) return
      const far = Math.hypot(tx, ty) > Math.min(innerWidth, innerHeight) * 0.3
      dx.kick(grab.vx); dy.kick(grab.vy); grab = null
      far ? putDown() : (dx.set(0), dy.set(0))
    }
    ph.addEventListener('pointerup', drop); ph.addEventListener('pointercancel', drop)
    addEventListener('resize', () => { if (held) { fit = Math.min(1, (innerHeight - 76) / 660, (innerWidth - 20) / 320); draw() } })

    return { pickUp, putDown, el: ph, get held() { return held } }
  }

  return { reduce, clamp, spring, svg, me, apps, mountPhone }
})()
