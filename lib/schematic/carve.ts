// The ending: a wall of the four card titles over the contact block. Blue and Red circle the cursor and meet in Hollow
// Purple, a hole that then carves through the wall wherever the cursor goes; a cut closes a few seconds later, and at
// the end of the page the hole takes the whole screen. One shader pass on a canvas of its own, see-through where it is
// open, so what shows through is the real contact block with its text and links. Riyan picked it from three
// previews (hollow-purple, in git history). Loaded and run only while the ending is near (app/components/schematic/CarveStage.tsx).

import { CARDS } from './content'
import { COMMON, program, texture } from './gl'
import { clamp, eInOut, seg, sm } from './kit'

/**
 * Where on the way through the wall (0 to 1) Purple is made, and where it starts to take the screen; how many seconds a
 * cut stays open, and until its glow has gone. How long the wall is, in screens, is set in app/schematic.css.
 */
export const CARVE = { make: 0.1, end: 0.6, hold: 3.2, life: 5.4 }

export interface Orb { x: number; y: number; r: number }

/** One frame of it, in the canvas's CSS pixels. An orb with a radius of 0 is not there. */
export interface Shot {
  blue: Orb
  red: Orb
  hole: Orb
  /** How much of a glowing sphere the hole still is, 0 to 1. */
  core: number
  flash: number
  /** Whether its name shows beside it. */
  named: boolean
}

export interface Carve {
  /** Runs the animation while the ending is on screen. */
  show(visible: boolean): void
  destroy(): void
}

/**
 * The reader's pointer, which app/components/schematic/CarveStage.tsx follows from the start of the page: where the
 * mouse is, once a move or a wheel has shown it, and whether a finger was used last.
 */
export interface Cursor { x: number; y: number; known: boolean; touch: boolean }

const GONE: Orb = { x: 0, y: 0, r: 0 }
/** Where each title's row starts, in screen widths, so the rows do not line up. */
const STARTS = [-0.03, -0.3, 0.04, -0.16]
const CUT = 4 // the cut is painted at a quarter of the canvas's size: its edge is soft, so it needs no more
const MARKS = 600 // the most marks a cut keeps

/** How big Hollow Purple is on a screen W by H: the width of what the cursor carves. */
export const holeRadius = (W: number, H: number) => clamp(Math.min(W, H) * 0.105, 52, 108) * 0.62

/**
 * The picture `p` of the way through the wall (0 to 1), `t` seconds in, with the pointer at (x, y) on a canvas W by H.
 * Until `make`, Blue and Red circle the pointer, closing in; from then the hole is at the pointer; from `end` it grows,
 * each step a multiple of the last so the growth looks even, until it covers the farthest corner.
 */
export function shot(p: number, t: number, x: number, y: number, W: number, H: number): Shot {
  const R = holeRadius(W, H), made = p >= CARVE.make
  const k = seg(p, 0, CARVE.make), turn = t * 1.3 + k * 5, apart = R * 2.4 * (1 - sm(k))
  const beside = (way: number): Orb => (made ? GONE : { x: x + Math.cos(turn) * apart * way, y: y + Math.sin(turn) * apart * way, r: R * 0.72 })
  const end = seg(p, CARVE.end, 1), cover = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) + 50
  // the sphere glows as it is made, then dims: what it is over is the contact block, which has to stay readable
  const glow = 0.15 + 0.35 * (1 - seg(p, CARVE.make, CARVE.make + 0.06))
  return {
    blue: beside(-1),
    red: beside(1),
    hole: { x, y, r: made ? R * (cover / R) ** eInOut(end) : 0 },
    core: made ? glow * (1 - end) : 0,
    flash: 0.6 * clamp(1 - Math.abs(p - CARVE.make) / 0.03) ** 2,
    named: p > CARVE.make + 0.025 && p < CARVE.make + 0.1,
  }
}

const SHADER = COMMON + `
uniform vec2 size;       // the canvas, CSS px
uniform float time;
uniform sampler2D words; // the four titles, one under another: how much line colour each texel gets
uniform vec2 perPx;      // texture coordinates per CSS px of the titles
uniform float pitch;     // CSS px from one row of the wall to the next
uniform float strip;     // CSS px from one title to the next in the texture
uniform float pad;       // CSS px of empty room round each title in the texture
uniform float scroll;    // how far the wall has moved up, CSS px
uniform vec4 starts;     // where each title's row starts, CSS px
uniform sampler2D marks; // the cut: soft marks along the cursor's path
uniform vec2 cut;        // how far each mark reaches and how wide the cut inside it is, CSS px; no cut while 0
uniform vec3 blue;       // x, y, radius
uniform vec3 red;
uniform vec4 hole;       // x, y, radius, and how much of a glowing sphere it still is
uniform float flash;
uniform vec3 bg;
uniform vec3 line;

// the site's three accents, which are Gojo's three techniques
const vec3 BLUE = vec3(0.180, 0.608, 1.0);
const vec3 RED = vec3(1.0, 0.141, 0.251);
const vec3 PURPLE = vec3(0.635, 0.302, 1.0);
const vec3 HOT = vec3(1.0, 0.93, 1.0);

float sq(float x) { return x * x; } // pow(x, 2.0) is undefined for a negative x

// How much line colour the wall has at q: rows of the titles, with a hairline under each row.
float wall(vec2 q) {
  float y = q.y + scroll, row = floor(y / pitch);
  if (row < 0.0) return 0.0;
  float local = y - row * pitch, w = mod(row, 4.0);
  float x = q.x - dot(starts, vec4(equal(vec4(w), vec4(0.0, 1.0, 2.0, 3.0))));
  float ink = textureLod(words, vec2(x + pad, w * strip + local + pad) * perPx, 0.0).r; // after a return: no derivatives
  float hair = 1.0 - smoothstep(0.3, 1.0, row > 0.0 ? min(local, pitch - local) : pitch - local);
  return min(1.0, ink + 0.2 * hair);
}

// A technique as light: the sphere, its glow, and three thin rings that fall in (way < 0) or leave (way > 0).
vec3 orb(vec2 p, vec3 o, vec3 tint, float way) {
  if (o.z <= 0.0) return vec3(0.0);
  float r = length(p - o.xy), R = o.z, rings = 0.0;
  for (int i = 0; i < 3; i++) {
    float ph = fract(time * 0.4 * way + float(i) / 3.0);
    rings += exp(-sq((r - R * (0.5 + 1.3 * ph)) / 1.1)) * (1.0 - ph);
  }
  return mix(tint, HOT, 0.7) * exp(-sq(r / (R * 0.36))) + tint * (0.4 * exp(-r / (R * 0.8)) + 0.7 * rings);
}

void main() {
  vec2 p = vec2(uv.x, 1.0 - uv.y) * size;

  // Purple. "gap" is the distance to the edge of what is open, in px, negative inside. The edge is torn, and it burns.
  vec2 hd = p - hole.xy;
  float hr = length(hd);
  vec2 dir = hd / max(hr, 1e-4);
  float rag = noise(p * 0.03 + vec2(3.0, time * 0.7)) - 0.5 + 0.35 * (noise(p * 0.12 + vec2(time * 1.6, 9.0)) - 0.5);
  float gap = 1e5;
  if (hole.z > 0.0) gap = hr - hole.z - (noise(dir * 2.4 + vec2(time * 0.5, 7.0)) - 0.5) * min(0.16 * hole.z, 30.0) - rag * min(0.1 * hole.z, 16.0);
  // the cut: each mark fades from 1 at its heart to 0 at its rim, cut.x out, which gives the distance from its heart
  if (cut.x > 0.0) gap = min(gap, cut.x * (1.0 - texture(marks, p / size).r) - cut.y - rag * 14.0);

  // Where this pixel's ink comes from. Red first: it pushes everything out of its radius and leaves the inside empty.
  // Then Blue: it swallows its radius into one point. They are each other's inverse, so where they meet the bends
  // cancel and all that is left is Red's empty circle. That circle is Purple.
  vec2 q = p;
  float kept = 1.0;
  if (red.z > 0.0) {
    vec2 d = q - red.xy;
    float r = length(d), R = red.z;
    float s2 = r * r - R * R * (1.0 - smoothstep(2.0 * R, 6.0 * R, r));
    kept = smoothstep(0.0, 3.0 * R, s2);
    q = red.xy + d * (sqrt(max(s2, 0.0)) / max(r, 1e-4));
  }
  if (blue.z > 0.0) {
    vec2 d = q - blue.xy;
    float r = length(d), R = blue.z;
    q = blue.xy + d * (sqrt(r * r + R * R * (1.0 - smoothstep(2.0 * R, 6.0 * R, r))) / max(r, 1e-4));
  }
  // beside the hole the wall shakes as if in heat
  q += (vec2(noise(p * 0.09 + vec2(time * 1.9, 0.0)), noise(p * 0.09 + vec2(31.0, -time * 1.9))) - 0.5) * 10.0 * exp(-max(gap, 0.0) / 40.0);

  // the words, whose ends turn hot purple at the edge, as the lines do that the page's cursor erases
  float heat = exp(-max(gap, 0.0) / 16.0);
  vec3 col = mix(bg, mix(line, mix(PURPLE, HOT, 0.35), heat), wall(q) * kept);
  // the field made visible: a lattice of points in the same bent space, lit only near a technique
  vec2 cell = (fract(q / 26.0) - 0.5) * 26.0;
  float dots = (1.0 - smoothstep(0.5, 1.4, length(cell))) * kept * 0.6;
  if (blue.z > 0.0) col += BLUE * dots * exp(-sq(length(p - blue.xy) / (blue.z * 3.2)));
  if (red.z > 0.0) col += RED * dots * exp(-sq(length(p - red.xy) / (red.z * 3.2)));

  // What is open shows the contact block under the canvas, and the light lies over both. The edge still shows what
  // Purple was made of: blue on one side, red on the other, turning slowly.
  float open = 1.0 - smoothstep(-1.0, 1.0, gap);
  float side = 0.5 + 0.5 * dot(dir, vec2(cos(time * 0.6), sin(time * 0.6)));
  vec3 edge = mix(mix(BLUE, RED, side), PURPLE, 0.5);
  vec3 light = vec3(0.0);
  if (hole.z > 0.0 || cut.x > 0.0) light = edge * (0.6 * exp(-max(gap, 0.0) / 34.0) * (1.0 - open) + 0.14 * exp(-max(-gap, 0.0) / 20.0) * open) + HOT * exp(-sq(gap / 2.0));
  if (hole.z > 0.0) light += hole.w * (mix(PURPLE, HOT, 0.75) * exp(-sq(hr / (hole.z * 0.5))) + PURPLE * 0.5 * exp(-hr / hole.z));
  light += orb(p, blue, BLUE, -1.0) + orb(p, red, RED, 1.0) + mix(PURPLE, HOT, 0.6) * flash * (0.08 + 1.4 * exp(-hr / 240.0));

  // premultiplied: the open part is see-through but for the light on it. A grain too fine to see keeps glows from banding.
  vec3 rgb = clamp(col * (1.0 - open) + light + (hash(gl_FragCoord.xy) - 0.5) / 255.0, 0.0, 1.0);
  fragColor = vec4(rgb, max(1.0 - open, max(rgb.r, max(rgb.g, rgb.b))));
}`

/** A colour of the page's, from 0 to 1. */
function tone(name: string) {
  const n = parseInt(getComputedStyle(document.documentElement).getPropertyValue(name).trim().slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

/** The four titles, painted once per size one under another, as grey: how much line colour each part gets. */
function paintTitles(W: number, H: number, ratio: number, most: number) {
  const size = Math.min(W * 0.15, H * 0.3), pad = 6
  const art = document.createElement('canvas'), g = art.getContext('2d')!
  const family = getComputedStyle(document.documentElement).getPropertyValue('--font-archivo') || 'Archivo'
  const face = () => {
    g.font = `800 ${size}px ${family}, sans-serif`
    if ('fontStretch' in g) g.fontStretch = 'expanded'
    if ('letterSpacing' in g) g.letterSpacing = `${-0.02 * size}px`
  }
  face()
  const titles = CARDS.map(card => card.title.toUpperCase())
  const wide = Math.ceil(Math.max(...titles.map(title => g.measureText(title).width))) + pad * 2
  const strip = Math.ceil(size) + pad * 2
  // on a wide screen the widest title passes what some graphics cards hold
  const scale = Math.min(ratio, most / wide, most / (strip * titles.length))
  art.width = Math.ceil(wide * scale)
  art.height = Math.ceil(strip * titles.length * scale)
  g.scale(scale, scale)
  face() // resizing the canvas forgot it
  g.fillStyle = '#000'
  g.fillRect(0, 0, wide, strip * titles.length)
  // each title sits in its line box as CSS would set it
  const box = g.measureText('H'), base = pad + (size - box.fontBoundingBoxAscent - box.fontBoundingBoxDescent) / 2 + box.fontBoundingBoxAscent
  g.lineWidth = 1.25
  g.lineJoin = 'round'
  titles.forEach((title, i) => {
    // one filled, the others in outline, as the Awards word is drawn
    if (i === 1) {
      g.fillStyle = 'rgb(235, 235, 235)'
      g.fillText(title, pad, i * strip + base)
    } else {
      g.strokeStyle = 'rgb(153, 153, 153)'
      g.strokeText(title, pad, i * strip + base)
    }
  })
  return { art, pitch: Math.round(size * 0.94), strip, pad, scale }
}

/** A soft round mark, white at its heart and black at its rim, that a cut is painted with. */
function paintBrush() {
  const brush = document.createElement('canvas')
  brush.width = brush.height = 128
  const g = brush.getContext('2d')!
  const fade = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  fade.addColorStop(0, '#fff')
  fade.addColorStop(1, '#000')
  g.fillStyle = fade
  g.fillRect(0, 0, 128, 128)
  return brush
}

/**
 * Starts the wall on the canvas pinned at the top of `ending`, or returns null if it cannot run well there. `tag` is
 * the name that shows beside Purple once it is made; `cursor` is the reader's pointer, which the caller keeps up to
 * date. `onLost` is called if the graphics context goes, taking the wall.
 */
export function createCarve(
  canvas: HTMLCanvasElement,
  { ending, tag, cursor, onLost }: { ending: HTMLElement; tag: HTMLElement; cursor: Cursor; onLost: () => void },
): Carve | null {
  const context = canvas.getContext('webgl2', { antialias: false, failIfMajorPerformanceCaveat: true })
  if (!context || context.isContextLost()) return null
  const gl = context
  let shader: ReturnType<typeof program>
  try {
    shader = program(gl, SHADER)
  } catch (error) {
    console.warn('The ending could not start.', error)
    return null
  }
  const at = shader.at
  const titles = texture(gl), marks = texture(gl)
  const cut = document.createElement('canvas'), pen = cut.getContext('2d')!, brush = paintBrush()
  const bg = tone('--bg'), line = tone('--line')
  let W = 1, H = 1, R = 1, reach = 280
  let rows = { pitch: 1, strip: 1, pad: 0, per: [0, 0] }

  function size() {
    const ratio = Math.min(devicePixelRatio || 1, 1.5)
    W = canvas.clientWidth
    H = canvas.clientHeight
    canvas.width = Math.max(2, Math.round(W * ratio))
    canvas.height = Math.max(2, Math.round(H * ratio))
    const { art, pitch, strip, pad, scale } = paintTitles(W, H, ratio, gl.getParameter(gl.MAX_TEXTURE_SIZE))
    gl.bindTexture(gl.TEXTURE_2D, titles)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, art)
    rows = { pitch, strip, pad, per: [scale / art.width, scale / art.height] }
    cut.width = Math.ceil(W / CUT)
    cut.height = Math.ceil(H / CUT)
    R = holeRadius(W, H)
    reach = Math.max(R * 4, 280) // wide enough that a mark's glow has died away where the mark ends
  }

  // In page pixels, so a cut moves with the words it was made in. Kept from frame to frame, as the eraser's trail is.
  const trail: { x: number; y: number; born: number }[] = []
  const pointer = { x: 0, y: 0 }
  let following = false, snap = true
  let raf = 0, last = 0, drawing = false, gone = false, blocking = false, named = false, cleared = false

  /** Extends the cut to the pointer while Purple is carving, lets old marks go, and paints what is left of it. */
  function cutAlong(p: number, scroll: number, now: number) {
    const tip = trail.at(-1), y = pointer.y + scroll
    if (p >= CARVE.make && p < CARVE.end && (!tip || Math.hypot(tip.x - pointer.x, tip.y - y) > 9)) trail.push({ x: pointer.x, y, born: now })
    while (trail.length && (now - trail[0].born > CARVE.life || trail.length > MARKS)) trail.shift()
    if (!trail.length) return
    pen.globalCompositeOperation = 'source-over'
    pen.globalAlpha = 1
    pen.fillStyle = '#000'
    pen.fillRect(0, 0, cut.width, cut.height)
    pen.globalCompositeOperation = 'lighten' // where marks overlap they join into one cut instead of piling up
    for (const mark of trail) {
      const y = mark.y - scroll
      if (y < -reach || y > H + reach) continue
      pen.globalAlpha = 1 - seg(now - mark.born, CARVE.hold, CARVE.life) ** 2
      pen.drawImage(brush, (mark.x - reach) / CUT, (y - reach) / CUT, (reach * 2) / CUT, (reach * 2) / CUT)
    }
    gl.bindTexture(gl.TEXTURE_2D, marks)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, cut)
  }

  // The wall takes clicks while it hides what is under it. Once Purple is made, the hole is wherever the mouse is, so
  // what the mouse is over is always in sight. A finger has no cursor, nor has a mouse not yet seen: they wait for the end.
  function hold(p: number, follow: boolean) {
    const wall = p < 1 && (!follow || p < CARVE.make)
    if (wall === blocking) return
    blocking = wall
    canvas.style.pointerEvents = wall ? 'auto' : ''
  }

  function name({ hole, named: on }: Shot) {
    if (on !== named) {
      named = on
      tag.classList.toggle('on', on)
    }
    if (on) tag.style.transform = `translate3d(${clamp(hole.x + hole.r * 0.72 + 8, 8, W - 150).toFixed(1)}px,${Math.max(8, hole.y - hole.r * 0.72 - 24).toFixed(1)}px,0)`
  }

  function draw(s: Shot, scroll: number, time: number) {
    cleared = false
    const drift = scroll * 0.05, gutter = clamp(W * 0.034, 18, 48) // the page's side margin, as --gl sets it
    const start = (i: number) => gutter + STARTS[i] * W + (i % 2 ? drift : -drift)
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.useProgram(shader.made)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, titles)
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, marks)
    gl.uniform1i(at('words'), 0)
    gl.uniform1i(at('marks'), 1)
    gl.uniform2f(at('size'), W, H)
    gl.uniform1f(at('time'), time)
    gl.uniform2f(at('perPx'), rows.per[0], rows.per[1])
    gl.uniform1f(at('pitch'), rows.pitch)
    gl.uniform1f(at('strip'), rows.strip)
    gl.uniform1f(at('pad'), rows.pad)
    gl.uniform1f(at('scroll'), scroll)
    gl.uniform4f(at('starts'), start(0), start(1), start(2), start(3))
    gl.uniform2f(at('cut'), trail.length ? reach : 0, R)
    gl.uniform3f(at('blue'), s.blue.x, s.blue.y, s.blue.r)
    gl.uniform3f(at('red'), s.red.x, s.red.y, s.red.r)
    gl.uniform4f(at('hole'), s.hole.x, s.hole.y, s.hole.r, s.core)
    gl.uniform1f(at('flash'), s.flash)
    gl.uniform3f(at('bg'), bg[0], bg[1], bg[2])
    gl.uniform3f(at('line'), line[0], line[1], line[2])
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.activeTexture(gl.TEXTURE0)
  }

  function frame(ms: number) {
    raf = requestAnimationFrame(frame)
    const now = ms / 1000, dt = last ? clamp(now - last, 0.001, 0.05) : 1 / 60, time = now % 600
    last = now
    // Read from the page each frame: what is above the ending can change height (the music block does), and a phone's
    // toolbar can make the screen taller without the page being laid out again.
    const box = ending.getBoundingClientRect(), top = canvas.getBoundingClientRect().top
    const track = Math.max(1, box.height - innerHeight), scroll = clamp(-box.top, 0, track)
    const p = scroll / track > 0.99 ? 1 : scroll / track // the page's end can sit a rounded pixel short of the track's
    // the pointer: the mouse once it has been seen, otherwise the middle of the wall, where it stays on a touch screen
    const follow = cursor.known && !cursor.touch
    if (follow !== following) snap = true // it jumps there instead of cutting its way over
    following = follow
    const k = snap ? 1 : 1 - Math.exp(-dt * 18)
    snap = false
    pointer.x += ((follow ? cursor.x : W / 2) - pointer.x) * k
    pointer.y += ((follow ? cursor.y - top : H / 2) - pointer.y) * k
    cutAlong(p, scroll, now)
    const s = shot(p, time, pointer.x, pointer.y, W, H)
    hold(p, follow)
    name(s)
    if (p < 1) draw(s, scroll, time)
    else if (!cleared) { // wide open: none of the wall is left
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      cleared = true
    }
  }

  const resized = new ResizeObserver(() => {
    const ratio = Math.min(devicePixelRatio || 1, 1.5)
    if (canvas.clientWidth && (Math.round(canvas.clientWidth * ratio) !== canvas.width || Math.round(canvas.clientHeight * ratio) !== canvas.height)) size()
  })
  const lost = () => {
    destroy()
    onLost()
  }
  function destroy() {
    gone = true
    cancelAnimationFrame(raf)
    drawing = false
    resized.disconnect()
    canvas.removeEventListener('webglcontextlost', lost)
    canvas.style.pointerEvents = ''
    tag.classList.remove('on')
  }

  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1) // the titles and the cut are one byte a texel, at any width
  size()
  resized.observe(canvas)
  canvas.addEventListener('webglcontextlost', lost)

  return {
    show(visible) {
      if (gone || visible === drawing) return
      drawing = visible
      last = 0
      if (!visible) {
        cancelAnimationFrame(raf)
        return
      }
      snap = true
      raf = requestAnimationFrame(frame)
    },
    destroy,
  }
}
