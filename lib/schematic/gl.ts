// The WebGL 2 pieces the page's own small effects share (awards.ts, carve.ts): one triangle that covers the canvas, the
// start of every fragment shader, and how a program and a texture are made.

const VERTEX = `#version 300 es
out vec2 uv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  uv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`

/** Where on the canvas a fragment is (`uv`, 0 to 1 from the bottom left), the output, and a hash and a value noise. */
export const COMMON = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 fragColor;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}`

/** Compiles a fragment shader with the covering triangle. Throws with the driver's log if either will not build. */
export function program(gl: WebGL2RenderingContext, fragment: string) {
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

/** A texture that is smoothed when scaled and does not repeat at its edges. Left bound. */
export function texture(gl: WebGL2RenderingContext) {
  const made = gl.createTexture()!
  gl.bindTexture(gl.TEXTURE_2D, made)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  return made
}
