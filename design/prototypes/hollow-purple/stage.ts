// Preview only. Two layers of the site's line art are drawn off screen with its own renderer, and one shader bends,
// opens and lights them: Blue pulls, Red pushes, and where the two meet the bends cancel and only the hole is left.
import {
  BufferAttribute, BufferGeometry, CanvasTexture, Color, ColorManagement, Group, LinearFilter, LinearSRGBColorSpace, Mesh, NoToneMapping,
  OrthographicCamera, Scene, ShaderMaterial, Vector2, Vector3, Vector4, WebGLRenderTarget, WebGLRenderer,
} from 'three'
import type { MeshBasicMaterial } from 'three'
import { createRenderer, type Renderer, type Rgb } from '../../../lib/schematic/renderer'

export interface Orb { x: number; y: number; r: number }

/** One stamp of the carved trench: where on screen, and how much of it is left (1 fresh, 0 healed). */
export interface Mark { x: number; y: number; a: number }

/** Everything the shader needs for one frame, in CSS pixels. */
export interface Shot {
  blue: Orb
  red: Orb
  /** Purple: the hole. The flash and the ring are centred on it even before it opens. */
  hole: Orb
  /** How much of a glowing sphere the hole still is, 0 to 1. */
  core: number
  /** How far Blue winds what it pulls in, in radians. */
  twist: number
  flash: number
  ring: [radius: number, strength: number]
  /** Scale of the layer seen through the hole, about the hole's centre. */
  zoom: number
  /** The layer behind is the contact block: ink on the accent colour. */
  sheet: boolean
  /** Whether the carved trench is showing. */
  cut: boolean
  /** Pixels between Blue and Red when a film wants that shown, or null. */
  gap: number | null
  say: { blue: boolean; red: boolean; purple: boolean }
}

/** Type painted for a layer: a flat piece `w` by `h` pixels. */
export interface Words { mesh: Mesh; w: number; h: number }

export interface Layer {
  lines: Renderer
  begin(): void
  end(): void
  add(words: Words): Words
  /** Drops the type and the lines, ready for another film. */
  clear(): void
}

// A layer holds weights, not colours: red is how much of the line colour a pixel gets, green how much accent.
// The shader mixes the real colours in, so one layer can be read as the dark page or as the contact block.
const LINE: Rgb = [255, 0, 0]
const ACCENT: Rgb = [0, 255, 0]
/** The trench is painted at a quarter of the screen's size: its edge is soft, so it needs no more. */
const CUT = 4

const vertexShader = /* glsl */ `
  void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }
`

const fragmentShader = /* glsl */ `
  uniform vec2 uSize;
  uniform float uDpr;
  uniform float uTime;
  uniform float uCalm;
  uniform sampler2D uA;
  uniform sampler2D uB;
  uniform sampler2D uMarks;
  uniform vec3 uBlue;
  uniform vec3 uRed;
  uniform vec4 uHole;
  uniform vec2 uRing;
  uniform float uTwist;
  uniform float uFlash;
  uniform float uZoom;
  uniform float uSheet;
  uniform vec2 uCut;
  uniform vec3 uBg;
  uniform vec3 uLine;
  uniform vec3 uAccent;
  uniform vec3 uInk;

  // the site's three accents, which are Gojo's three techniques
  const vec3 BLUE = vec3(0.180, 0.608, 1.0);
  const vec3 RED = vec3(1.0, 0.141, 0.251);
  const vec3 PURPLE = vec3(0.635, 0.302, 1.0);
  const vec3 HOT = vec3(1.0, 0.93, 1.0);

  float sq(float x) { return x * x; } // pow(x, 2.0) is undefined for a negative x
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }

  // A layer's weights at CSS pixel p. Beyond the screen there is nothing to pull in.
  vec4 ink(sampler2D map, vec2 p) {
    vec2 uv = vec2(p.x, uSize.y - p.y) / uSize;
    vec2 on = step(vec2(0.0), uv) * step(uv, vec2(1.0));
    return texture2D(map, uv) * on.x * on.y;
  }

  vec3 paint(vec4 w, vec3 bg, vec3 line, vec3 accent) {
    return bg * (1.0 - min(1.0, w.r + w.g)) + line * w.r + accent * w.g;
  }

  // A technique as light: the sphere, its glow, and three thin rings that fall in (way < 0) or leave (way > 0).
  vec3 orb(vec2 p, vec3 o, vec3 tint, float way) {
    if (o.z <= 0.0) return vec3(0.0);
    float r = length(p - o.xy), R = o.z, rings = 0.0;
    for (int i = 0; i < 3; i++) {
      float ph = fract(uTime * 0.4 * way + float(i) / 3.0);
      rings += exp(-sq((r - R * (0.5 + 1.3 * ph)) / 1.1)) * (1.0 - ph);
    }
    return mix(tint, HOT, 0.7) * exp(-sq(r / (R * 0.36))) + tint * (0.4 * exp(-r / (R * 0.8)) + 0.7 * rings);
  }

  void main() {
    vec2 p = vec2(gl_FragCoord.x, uSize.y * uDpr - gl_FragCoord.y) / uDpr;
    float live = 1.0 - uCalm; // reduced motion: no bending, no shaking, no flash

    // Purple. "gap" is the distance to the hole's edge in pixels, negative inside it. The edge is torn, and it burns.
    vec2 hd = p - uHole.xy;
    float hr = length(hd);
    vec2 dir = hd / max(hr, 1e-4);
    float rag = (noise(p * 0.03 + vec2(3.0, uTime * 0.7)) - 0.5 + 0.35 * (noise(p * 0.12 + vec2(uTime * 1.6, 9.0)) - 0.5)) * live;
    float gap = 1e5;
    if (uHole.z > 0.0) gap = hr - uHole.z - (noise(dir * 2.4 + vec2(uTime * 0.5, 7.0)) - 0.5) * live * min(0.16 * uHole.z, 30.0) - rag * min(0.1 * uHole.z, 16.0);
    // the trench: each mark fades from 1 at its heart to 0 at its rim (uCut.x pixels out), which gives the distance
    // from its heart; the hole is what lies within uCut.y of one
    if (uCut.x > 0.0) gap = min(gap, uCut.x * (1.0 - texture2D(uMarks, p / uSize).r) - uCut.y - rag * 14.0);

    // Where this pixel's ink comes from. Red first: it pushes everything out of its radius and leaves the inside
    // empty. Then Blue: it swallows its radius into one point and winds what it pulls. They are each other's inverse,
    // so at the same place and size they cancel, and all that remains is Red's empty circle. That circle is Purple.
    vec2 q = p;
    float kept = 1.0;
    if (uRed.z > 0.0 && live > 0.5) {
      vec2 d = q - uRed.xy;
      float r = length(d), R = uRed.z;
      float s2 = r * r - R * R * (1.0 - smoothstep(2.0 * R, 6.0 * R, r));
      kept = smoothstep(0.0, 3.0 * R, s2);
      q = uRed.xy + d * (sqrt(max(s2, 0.0)) / max(r, 1e-4));
    }
    if (uBlue.z > 0.0 && live > 0.5) {
      vec2 d = q - uBlue.xy;
      float r = length(d), R = uBlue.z, w = 1.0 - smoothstep(2.0 * R, 6.0 * R, r);
      float turn = uTwist * w * R * R / (r * r + R * R);
      d = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * d;
      q = uBlue.xy + d * (sqrt(r * r + R * R * w) / max(r, 1e-4));
    }
    // beside the hole the page shakes as if in heat
    q += (vec2(noise(p * 0.09 + vec2(uTime * 1.9, 0.0)), noise(p * 0.09 + vec2(31.0, -uTime * 1.9))) - 0.5) * 10.0 * exp(-max(gap, 0.0) / 40.0) * live;

    vec4 a = ink(uA, q) * kept;
    vec3 torn = mix(PURPLE, HOT, 0.35); // line ends at the edge turn hot purple, as the site's eraser leaves them
    float heat = exp(-max(gap, 0.0) / 16.0);
    vec3 col = paint(a, uBg, mix(uLine, torn, heat), mix(uAccent, torn, heat));

    // the field made visible: a lattice of points in the same bent space, lit only near a technique
    vec2 cell = (fract(q / 26.0) - 0.5) * 26.0;
    float point = (1.0 - smoothstep(0.5, 1.4, length(cell))) * kept * live;
    float nearBlue = uBlue.z > 0.0 ? exp(-sq(length(p - uBlue.xy) / (uBlue.z * 3.2))) : 0.0;
    float nearRed = uRed.z > 0.0 ? exp(-sq(length(p - uRed.xy) / (uRed.z * 3.2))) : 0.0;
    col += (BLUE * nearBlue + RED * nearRed) * point * 0.6;

    // through the hole: the layer behind
    float open = 1.0 - smoothstep(-1.0, 1.0, gap);
    if (open > 0.0) {
      vec4 b = ink(uB, uHole.xy + hd / uZoom);
      col = mix(col, uSheet > 0.5 ? paint(b, uAccent, uInk, uInk) : paint(b, uBg, uLine, uAccent), open);
    }

    // light. The edge still shows what it was made of: blue on one side, red on the other, turning slowly.
    float side = 0.5 + 0.5 * dot(dir, vec2(cos(uTime * 0.6), sin(uTime * 0.6)));
    vec3 edge = mix(mix(BLUE, RED, side), PURPLE, 0.5);
    float lit = uHole.z > 0.0 || uCut.x > 0.0 ? 1.0 : 0.0;
    col += lit * edge * (0.6 * exp(-max(gap, 0.0) / 34.0) * (1.0 - open) + 0.35 * exp(-max(-gap, 0.0) / 20.0) * open * (1.0 - 0.6 * uSheet));
    col += lit * HOT * exp(-sq(gap / 2.0));
    if (uHole.z > 0.0) col += uHole.w * (mix(PURPLE, HOT, 0.75) * exp(-sq(hr / (uHole.z * 0.5))) + PURPLE * 0.5 * exp(-hr / uHole.z));
    col += orb(p, uBlue, BLUE, -1.0) + orb(p, uRed, RED, 1.0);
    col += HOT * uRing.y * exp(-sq((hr - uRing.x) / 2.2));
    col += mix(PURPLE, HOT, 0.6) * uFlash * live * (0.08 + 1.4 * exp(-hr / 240.0));
    col += (hash(gl_FragCoord.xy) - 0.5) / 255.0; // a grain too fine to see, so the glows do not band

    gl_FragColor = vec4(col, 1.0);
  }
`

function createLayer() {
  const lines = createRenderer()
  const type = new Group()
  const scene = new Scene()
  scene.add(lines.group, type)
  const target = new WebGLRenderTarget(1, 1, { depthBuffer: false })
  const layer: Layer = {
    lines,
    begin: () => lines.begin(LINE, ACCENT),
    end: () => lines.end(),
    add(words) {
      type.add(words.mesh)
      return words
    },
    clear() {
      for (const child of type.children) {
        const { geometry, material } = child as Mesh<BufferGeometry, MeshBasicMaterial>
        geometry.dispose()
        material.alphaMap?.dispose()
        material.dispose()
      }
      type.clear()
      lines.begin(LINE, ACCENT)
      lines.end()
    },
  }
  return { layer, type, scene, target }
}

export function createStage(holder: HTMLElement) {
  ColorManagement.enabled = false // colours reach the screen as written, as they do on the site
  const gl = new WebGLRenderer({ antialias: false, alpha: false })
  gl.outputColorSpace = LinearSRGBColorSpace
  gl.toneMapping = NoToneMapping
  gl.setClearColor(0x000000, 0)
  holder.append(gl.domElement)
  const camera = new OrthographicCamera()
  camera.position.z = 10
  camera.near = 0
  camera.far = 100
  const a = createLayer(), b = createLayer()
  let dpr = 1
  let trench = { reach: 0, width: 0 } // how far out each mark fades, and how wide the cut inside it is

  // the trench: a small canvas of soft marks, repainted whenever it changes
  const cut = document.createElement('canvas')
  const cutMap = new CanvasTexture(cut)
  cutMap.flipY = false
  cutMap.generateMipmaps = false
  cutMap.minFilter = LinearFilter
  const mark = document.createElement('canvas')
  mark.width = mark.height = 128
  const brush = mark.getContext('2d')!
  const fade = brush.createRadialGradient(64, 64, 0, 64, 64, 64)
  fade.addColorStop(0, '#fff')
  fade.addColorStop(1, '#000')
  brush.fillStyle = fade
  brush.fillRect(0, 0, 128, 128)

  const uniforms = {
    uSize: { value: new Vector2(1, 1) }, uDpr: { value: 1 }, uTime: { value: 0 }, uCalm: { value: 0 },
    uA: { value: a.target.texture }, uB: { value: b.target.texture }, uMarks: { value: cutMap },
    uBlue: { value: new Vector3() }, uRed: { value: new Vector3() }, uHole: { value: new Vector4() }, uRing: { value: new Vector2() },
    uTwist: { value: 0 }, uFlash: { value: 0 }, uZoom: { value: 1 }, uSheet: { value: 0 }, uCut: { value: new Vector2() },
    uBg: { value: new Color() }, uLine: { value: new Color() }, uAccent: { value: new Color() }, uInk: { value: new Color() },
  }
  const triangle = new BufferGeometry() // one triangle that covers the screen
  triangle.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
  const picture = new Mesh(triangle, new ShaderMaterial({ uniforms, vertexShader, fragmentShader, depthTest: false, depthWrite: false }))
  picture.frustumCulled = false
  const screen = new Scene()
  screen.add(picture)

  return {
    a: a.layer,
    b: b.layer,
    dpr: () => dpr,

    size(w: number, h: number) {
      dpr = Math.min(devicePixelRatio, w < 720 ? 1.5 : 2)
      gl.setPixelRatio(dpr)
      gl.setSize(w, h)
      Object.assign(camera, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 })
      camera.updateProjectionMatrix()
      for (const { layer, type, target } of [a, b]) {
        target.setSize(Math.round(w * dpr), Math.round(h * dpr))
        layer.lines.resize(w, h)
        type.position.set(-w / 2, h / 2, 0) // pixels with y down, like the lines beside it
        type.scale.set(1, -1, 1)
      }
      uniforms.uSize.value.set(w, h)
      uniforms.uDpr.value = dpr
      cutMap.dispose() // a texture keeps the size it was first given
      cut.width = Math.ceil(w / CUT)
      cut.height = Math.ceil(h / CUT)
      cutMap.needsUpdate = true
    },

    /** Reads the page's colours, which change with the accent. */
    palette() {
      const css = getComputedStyle(document.documentElement)
      const read = (color: Color, name: string) => color.set(css.getPropertyValue(name).trim())
      read(uniforms.uBg.value, '--bg')
      read(uniforms.uLine.value, '--line')
      read(uniforms.uAccent.value, '--accent')
      read(uniforms.uInk.value, '--ink')
    },

    /** Repaints the trench from its marks: a cut `width` pixels to either side of each. */
    carve(marks: Mark[], width: number) {
      const radius = Math.max(width * 4, 280) // wide enough that the glow has died away where a mark ends
      trench = { reach: radius, width }
      const g = cut.getContext('2d')!
      g.globalCompositeOperation = 'source-over'
      g.globalAlpha = 1
      g.fillStyle = '#000'
      g.fillRect(0, 0, cut.width, cut.height)
      g.globalCompositeOperation = 'lighten' // overlapping marks join into one trench instead of piling up
      for (const { x, y, a: left } of marks) {
        g.globalAlpha = left
        g.drawImage(mark, (x - radius) / CUT, (y - radius) / CUT, (radius * 2) / CUT, (radius * 2) / CUT)
      }
      cutMap.needsUpdate = true
    },

    render(shot: Shot, time: number, calm: boolean) {
      uniforms.uTime.value = time
      uniforms.uCalm.value = calm ? 1 : 0
      uniforms.uBlue.value.set(shot.blue.x, shot.blue.y, shot.blue.r)
      uniforms.uRed.value.set(shot.red.x, shot.red.y, shot.red.r)
      uniforms.uHole.value.set(shot.hole.x, shot.hole.y, shot.hole.r, shot.core)
      uniforms.uRing.value.set(shot.ring[0], shot.ring[1])
      uniforms.uTwist.value = shot.twist
      uniforms.uFlash.value = shot.flash
      uniforms.uZoom.value = shot.zoom
      uniforms.uSheet.value = shot.sheet ? 1 : 0
      uniforms.uCut.value.set(shot.cut ? trench.reach : 0, trench.width)
      gl.setRenderTarget(a.target)
      gl.render(a.scene, camera)
      if (shot.hole.r > 0 || shot.cut) { // nothing shows the layer behind until there is a hole
        gl.setRenderTarget(b.target)
        gl.render(b.scene, camera)
      }
      gl.setRenderTarget(null)
      gl.render(screen, camera)
    },
  }
}
