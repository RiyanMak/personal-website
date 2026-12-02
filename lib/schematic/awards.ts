// The Awards effect: the giant word AWARDS, lit from inside by the cursor's wake, with an eye on each side that opens
// where the cursor lingers. Two small shader passes on a canvas of its own, transparent where nothing is lit, so the
// page's background shows through. The eyes are drawn here; only their colours come from the anime, measured from a
// frame Riyan sent. Loaded and run only while the section is near (app/components/schematic/AwardsStage.tsx).

import { did } from './dom'
import { linger } from './linger'

const VERTEX = `#version 300 es
out vec2 uv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  uv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`

const COMMON = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 fragColor;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}`

// the wake: the light there was, carried a little by a slow swirl, plus a stroke where the cursor has just been
const WAKE = COMMON + `
uniform sampler2D prev;
uniform vec2 from, to;
uniform float aspect, time, strength, keep;
void main() {
  vec2 q = uv * vec2(aspect, 1.0);
  float e = 0.02, t = time * 0.1;
  float n = noise(q * 2.4 + t);
  vec2 curl = vec2(noise(q * 2.4 + vec2(0.0, e) + t) - n, n - noise(q * 2.4 + vec2(e, 0.0) + t)) / e;
  float old = texture(prev, uv - curl * 0.0013 / vec2(aspect, 1.0)).r * keep - 0.0014;
  vec2 a = from * vec2(aspect, 1.0), b = to * vec2(aspect, 1.0), ab = b - a;
  float k = clamp(dot(q - a, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
  float radius = 0.14 + 0.05 * (noise(q * 6.0 - time * 0.4) - 0.5);
  float add = smoothstep(radius, 0.0, length(q - a - ab * k)) * strength;
  fragColor = vec4(clamp(max(old, old * 0.45 + add), 0.0, 1.0), 0.0, 0.0, 1.0);
}`

const SCENE = COMMON + `
uniform sampler2D mask, wake;
uniform float aspect, time, hw, stacked;
uniform vec2 eyeL, eyeR, openness, look;

const vec3 RIM = vec3(0.059, 0.071, 0.306);   // #0f124e
const vec3 ROYAL = vec3(0.133, 0.267, 0.784); // #2244c8
const vec3 SKY = vec3(0.259, 0.651, 0.898);   // #42a6e5
const vec3 CYAN = vec3(0.498, 0.953, 0.973);  // #7ff3f8
const vec3 ICE = vec3(0.929, 0.996, 1.0);     // #edfeff
const vec3 PUPIL = vec3(0.129, 0.267, 0.859); // #2144db
const vec3 HALO = vec3(0.278, 0.561, 0.608);  // #478f9b

// from the rim's navy (0) to the brightest light (1)
vec3 ramp(float v) {
  vec3 c = mix(RIM, ROYAL, smoothstep(0.0, 0.32, v));
  c = mix(c, SKY, smoothstep(0.3, 0.58, v));
  c = mix(c, CYAN, smoothstep(0.56, 0.82, v));
  return mix(c, ICE, smoothstep(0.84, 1.0, v));
}

// the iris from its centre (0) to its edge (1): a blue pupil in near-white, out through cyan and royal to navy
vec3 iris(float r) {
  vec3 c = mix(ICE, CYAN, smoothstep(0.34, 0.52, r));
  c = mix(c, SKY, smoothstep(0.52, 0.68, r));
  c = mix(c, ROYAL, smoothstep(0.66, 0.84, r));
  c = mix(c, RIM, smoothstep(0.86, 1.0, r));
  return mix(PUPIL, c, smoothstep(0.19, 0.29, r));
}

// one eye, in half-widths; side mirrors it
vec3 eye(vec2 p, float open, vec2 gaze, float side) {
  p.x *= side;
  gaze.x *= side;
  float x = clamp(p.x, -1.0, 1.0), k = max(0.0, 1.0 - x * x);
  float tilt = 0.09 * x;
  float up = tilt + 0.48 * pow(k, 0.72) * open;
  float lo = tilt - 0.32 * pow(k, 0.9) * open;
  float within = smoothstep(1.0, 0.96, abs(p.x)) * smoothstep(0.0, 0.03, up - p.y) * smoothstep(0.0, 0.03, p.y - lo) * smoothstep(0.0, 0.14, open);
  vec2 d = p - vec2(gaze.x * 0.17, gaze.y * 0.07 + 0.05);
  float r = length(d) / 0.52;
  // the white bleeds outwards unevenly, gently
  vec2 around = d / max(length(d), 1e-4);
  float uneven = r + (noise(around * 2.4 + 7.0) - 0.5) * 0.16 * smoothstep(0.25, 0.5, r) * smoothstep(1.0, 0.72, r);
  vec3 white = vec3(0.07, 0.11, 0.17) + HALO * exp(-max(r - 1.0, 0.0) * 4.5) * 0.85;
  vec3 col = mix(iris(min(uneven, 1.0)), white, smoothstep(0.95, 1.06, r));
  col += vec3(1.0) * smoothstep(0.17, 0.03, length(d / 0.52 - vec2(-0.34, 0.36))) * 0.75;
  col *= mix(0.45, 1.0, smoothstep(0.0, 0.26, up - p.y)) * within;
  col += SKY * exp(-r * r * 0.9) * 0.2 * open;
  // pale lashes: one tapered lid line and a few soft strands
  float above = p.y - up;
  float sweep = p.x - max(0.0, above) * 0.9;
  float strand = pow(max(0.0, 1.0 - abs(fract(sweep * 4.5) - 0.5) * 3.0), 2.0);
  float reach = 0.025 + 0.02 * smoothstep(-0.6, 0.8, x) + strand * 0.16 * smoothstep(-0.2, 0.9, x);
  float lash = smoothstep(1.02, 0.86, abs(p.x)) * smoothstep(-0.022, 0.008, above) * smoothstep(reach, reach - 0.03, above);
  float under = smoothstep(1.0, 0.82, abs(p.x)) * smoothstep(0.022, 0.0, abs(p.y - lo)) * 0.35;
  return mix(col, vec3(0.82, 0.9, 0.96), clamp(lash + under, 0.0, 1.0) * smoothstep(0.0, 0.2, open));
}

void main() {
  vec2 pos = uv * vec2(aspect, 1.0);
  vec3 word = texture(mask, uv).rgb; // red: the letters, green: their outline
  float d = texture(wake, uv).r;
  d = clamp(d + (noise(pos * 2.2 + time * 0.16) - 0.5) * 0.14 * smoothstep(0.0, 0.2, d), 0.0, 1.0);

  vec3 edge = mix(vec3(0.17, 0.168, 0.163), ICE, smoothstep(0.0, 0.5, d)) * word.g;
  vec3 col = ramp(d) * word.r * smoothstep(0.02, 0.34, d);
  col += ramp(d * 0.5) * d * (1.0 - word.r) * 0.22;

  vec2 eased = openness * openness * (3.0 - 2.0 * openness);
  float side = mix(smoothstep(-0.08, 0.08, pos.x - aspect * 0.5), smoothstep(0.03, -0.03, uv.y - 0.5), stacked); // 0 for the first eye
  float shown = mix(eased.x, eased.y, side);
  vec3 behind = eye((pos - eyeL) / hw, eased.x, look, -1.0) + eye((pos - eyeR) / hw, eased.y, look, 1.0);
  col = mix(col, behind, shown * word.r);
  col += behind * (1.0 - word.r) * 0.09 + edge;

  vec2 inside = smoothstep(vec2(0.0), vec2(0.05, 0.14), uv) * smoothstep(vec2(0.0), vec2(0.05, 0.14), 1.0 - uv);
  col = min(col, vec3(1.0)) * inside.x * inside.y;
  fragColor = vec4(col, max(col.r, max(col.g, col.b))); // premultiplied: unlit means see-through
}`

export interface Awards {
  /** Runs the animation while the section is on screen. */
  show(visible: boolean): void
  destroy(): void
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))

function program(gl: WebGL2RenderingContext, fragment: string) {
  const made = gl.createProgram()!
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? 'shader')
    gl.attachShader(made, shader)
  }
  gl.linkProgram(made)
  if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(made) ?? 'link')
  const found = new Map<string, WebGLUniformLocation | null>()
  const at = (name: string) => {
    if (!found.has(name)) found.set(name, gl.getUniformLocation(made, name))
    return found.get(name)!
  }
  return { made, at }
}

function texture(gl: WebGL2RenderingContext) {
  const made = gl.createTexture()!
  gl.bindTexture(gl.TEXTURE_2D, made)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  return made
}

/** The word, painted once per size: red is the letters, green their outline. Returns where the eyes go. */
function paintWord(canvas: HTMLCanvasElement) {
  const { width: W, height: H } = canvas
  const art = document.createElement('canvas')
  art.width = W
  art.height = H
  const g = art.getContext('2d')!
  const family = getComputedStyle(document.documentElement).getPropertyValue('--font-archivo') || 'Archivo'
  const lines = canvas.clientWidth < 600 ? ['AWA', 'RDS'] : ['AWARDS']
  const font = (size: number) => {
    g.font = `850 ${size}px ${family}, sans-serif`
    if ('fontStretch' in g) g.fontStretch = 'expanded'
  }
  font(100)
  const widest = Math.max(...lines.map(line => g.measureText(line).width))
  const size = Math.min((W * 0.94 * 100) / widest, (H * 0.86) / (lines.length * 0.82))
  font(size)
  g.textAlign = 'center'
  const cap = size * 0.72, gap = size * 0.1
  const top = (H - lines.length * cap - (lines.length - 1) * gap) / 2
  g.fillStyle = '#000'
  g.fillRect(0, 0, W, H)
  g.globalCompositeOperation = 'lighter'
  g.fillStyle = '#ff0000'
  g.strokeStyle = '#00ff00'
  g.lineWidth = Math.max(1.4, size * 0.005)
  lines.forEach((line, i) => {
    const y = top + cap + i * (cap + gap)
    g.fillText(line, W / 2, y)
    g.strokeText(line, W / 2, y)
  })
  const aspect = W / H
  const wide = (Math.max(...lines.map(line => g.measureText(line).width)) / W) * aspect
  // side by side on one line; one to a line when the word is stacked, so no eye falls into the gap between them
  const stacked = lines.length > 1
  const middleOf = (i: number) => 1 - (top + cap / 2 + i * (cap + gap)) / H
  const first = stacked ? { x: aspect / 2, y: middleOf(0) } : { x: aspect / 2 - wide * 0.25, y: 0.5 }
  const second = stacked ? { x: aspect / 2, y: middleOf(1) } : { x: aspect / 2 + wide * 0.25, y: 0.5 }
  return { art, stacked, first, second, hw: wide * (stacked ? 0.34 : 0.19) }
}

/**
 * Starts the effect on a canvas, or returns null if it cannot run well there. `still` draws the eyes open, once, with
 * nothing moving (reduced motion).
 */
export function createAwards(canvas: HTMLCanvasElement, { still, onLost }: { still: boolean; onLost: () => void }): Awards | null {
  const gl = canvas.getContext('webgl2', { antialias: false, failIfMajorPerformanceCaveat: true })
  if (!gl || gl.isContextLost()) return null
  let wake: ReturnType<typeof program>, scene: ReturnType<typeof program>
  try {
    wake = program(gl, WAKE)
    scene = program(gl, SCENE)
  } catch (error) {
    console.warn('The Awards effect could not start.', error)
    return null
  }
  const floats = !!gl.getExtension('EXT_color_buffer_float')
  const mask = texture(gl)
  const targets = [0, 1].map(() => ({ t: texture(gl), f: gl.createFramebuffer()! }))
  let front = 0, wide = 1, high = 1, eyes = { hw: 0.3, stacked: false, first: { x: 0.5, y: 0.5 }, second: { x: 1.5, y: 0.5 } }

  function size() {
    const ratio = Math.min(devicePixelRatio || 1, 1.5)
    canvas.width = Math.max(2, Math.round(canvas.clientWidth * ratio))
    canvas.height = Math.max(2, Math.round(canvas.clientHeight * ratio))
    wide = Math.max(2, canvas.width >> 2)
    high = Math.max(2, canvas.height >> 2)
    for (const target of targets) {
      gl!.bindTexture(gl!.TEXTURE_2D, target.t)
      gl!.texImage2D(gl!.TEXTURE_2D, 0, floats ? gl!.RGBA16F : gl!.RGBA8, wide, high, 0, gl!.RGBA, floats ? gl!.HALF_FLOAT : gl!.UNSIGNED_BYTE, null)
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, target.f)
      gl!.framebufferTexture2D(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT0, gl!.TEXTURE_2D, target.t, 0)
      gl!.clearColor(0, 0, 0, 1)
      gl!.clear(gl!.COLOR_BUFFER_BIT)
    }
    const painted = paintWord(canvas)
    eyes = painted
    gl!.bindTexture(gl!.TEXTURE_2D, mask)
    gl!.pixelStorei(gl!.UNPACK_FLIP_Y_WEBGL, true)
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, painted.art)
  }

  // where the real cursor is (null when it is elsewhere), and the eased point that actually draws
  let real: { x: number; y: number } | null = null
  let at = { x: 0.5, y: 0.5 }, was = at, gaze = { x: 0, y: 0 }
  let open: [number, number] = still ? [1, 1] : [0, 0]
  // which eyes have been fully open at some point, and whether the page has been told that both have
  let opened: [boolean, boolean] = [false, false], told = false
  let leftAt = -Infinity, drawing = false, last = 0, raf = 0

  const place = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect()
    const next = { x: clamp((event.clientX - box.left) / box.width), y: clamp(1 - (event.clientY - box.top) / box.height) }
    if (!real) { at = next; was = next } // arriving does not streak across from wherever the light was
    real = next
  }
  const leave = () => {
    real = null
    leftAt = performance.now() / 1000
  }

  function draw(time: number, strength: number, dt: number) {
    const g = gl!, aspect = canvas.width / canvas.height
    if (!still) {
      g.viewport(0, 0, wide, high)
      g.useProgram(wake.made)
      g.bindFramebuffer(g.FRAMEBUFFER, targets[1 - front].f)
      g.activeTexture(g.TEXTURE0)
      g.bindTexture(g.TEXTURE_2D, targets[front].t)
      g.uniform1i(wake.at('prev'), 0)
      g.uniform2f(wake.at('from'), was.x, was.y)
      g.uniform2f(wake.at('to'), at.x, at.y)
      g.uniform1f(wake.at('aspect'), aspect)
      g.uniform1f(wake.at('time'), time)
      g.uniform1f(wake.at('strength'), strength)
      g.uniform1f(wake.at('keep'), Math.pow(0.982, dt * 60))
      g.drawArrays(g.TRIANGLES, 0, 3)
      front = 1 - front
    }
    g.bindFramebuffer(g.FRAMEBUFFER, null)
    g.viewport(0, 0, canvas.width, canvas.height)
    g.useProgram(scene.made)
    g.activeTexture(g.TEXTURE0)
    g.bindTexture(g.TEXTURE_2D, mask)
    g.activeTexture(g.TEXTURE1)
    g.bindTexture(g.TEXTURE_2D, targets[front].t)
    g.uniform1i(scene.at('mask'), 0)
    g.uniform1i(scene.at('wake'), 1)
    g.uniform1f(scene.at('aspect'), aspect)
    g.uniform1f(scene.at('time'), time)
    g.uniform1f(scene.at('hw'), eyes.hw)
    g.uniform1f(scene.at('stacked'), eyes.stacked ? 1 : 0)
    g.uniform2f(scene.at('eyeL'), eyes.first.x, eyes.first.y)
    g.uniform2f(scene.at('eyeR'), eyes.second.x, eyes.second.y)
    g.uniform2f(scene.at('openness'), open[0], open[1])
    g.uniform2f(scene.at('look'), gaze.x, gaze.y)
    g.drawArrays(g.TRIANGLES, 0, 3)
    g.activeTexture(g.TEXTURE0)
  }

  function frame(ms: number) {
    const now = ms / 1000, dt = last ? clamp(now - last, 0.001, 0.05) : 1 / 60, time = now % 600
    last = now
    // left alone, it plays by itself, drifting from one eye to the other
    const alone = !real && now - leftAt > 2.5
    const drift = clamp(0.36 * Math.sin(time * 0.5), -0.28, 0.28), bob = Math.sin(time * 1.1)
    const to = real ?? (alone ? (eyes.stacked ? { x: 0.5 + 0.2 * bob, y: 0.5 - drift } : { x: 0.5 + drift, y: 0.5 + 0.1 * bob }) : null)
    was = at
    if (to) {
      const k = 1 - Math.exp(-dt * 12)
      at = { x: at.x + (to.x - at.x) * k, y: at.y + (to.y - at.y) * k }
    }
    // stacked, the first eye is the upper line and the second the lower, so up and down stand in for left and right
    open = linger(open, to && eyes.stacked ? { x: to.y > 0.5 ? 0.25 : 0.75, y: Math.abs(to.x - 0.5) < 0.45 ? 0.5 : 0 } : to, dt)
    opened = [opened[0] || open[0] >= 1, opened[1] || open[1] >= 1]
    if (opened[0] && opened[1] && !told) {
      told = true
      did('eyes')
    }
    const k = 1 - Math.exp(-dt * 5)
    gaze = { x: gaze.x + (clamp((at.x - 0.5) * 3, -1, 1) - gaze.x) * k, y: gaze.y + (clamp((at.y - 0.5) * 2.6, -1, 1) - gaze.y) * k }
    // the wake grows with movement: a resting cursor lets it settle away
    draw(time, clamp(Math.hypot(at.x - was.x, at.y - was.y) / 0.004), dt)
    raf = requestAnimationFrame(frame)
  }

  const resized = new ResizeObserver(() => {
    const ratio = Math.min(devicePixelRatio || 1, 1.5)
    // the stage's height follows the window's height, so either side can change on its own
    if (Math.abs(canvas.clientWidth * ratio - canvas.width) <= 2 && Math.abs(canvas.clientHeight * ratio - canvas.height) <= 2) return
    size()
    if (still) draw(0, 0, 0)
  })
  const lost = () => {
    destroy()
    onLost()
  }
  let gone = false
  function destroy() {
    gone = true
    cancelAnimationFrame(raf)
    drawing = false
    resized.disconnect()
    canvas.removeEventListener('pointermove', place)
    canvas.removeEventListener('pointerdown', place)
    canvas.removeEventListener('pointerleave', leave)
    canvas.removeEventListener('pointercancel', leave)
    canvas.removeEventListener('webglcontextlost', lost)
  }

  size()
  resized.observe(canvas)
  canvas.addEventListener('webglcontextlost', lost)
  if (still) draw(0, 0, 0)
  else {
    canvas.addEventListener('pointermove', place, { passive: true })
    canvas.addEventListener('pointerdown', place, { passive: true })
    canvas.addEventListener('pointerleave', leave)
    canvas.addEventListener('pointercancel', leave)
  }

  return {
    show(visible) {
      if (gone || still || visible === drawing) return
      drawing = visible
      last = 0
      if (visible) {
        leftAt = performance.now() / 1000 - 1 // a moment of the plain word before it starts playing by itself
        raf = requestAnimationFrame(frame)
      }
      else cancelAnimationFrame(raf)
    },
    destroy,
  }
}
