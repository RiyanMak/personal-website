// The parts of LiquidGlass the shop uses. See README.md in this folder for where liquidglass.js comes from.

export interface GlassConfig {
  blurAmount: number
  refraction: number
  chromAberration: number
  edgeHighlight: number
  specular: number
  fresnel: number
  cornerRadius: number
  zRadius: number
  shadowOpacity: number
  shadowSpread: number
}

export interface LiquidGlassInstance {
  readonly fps: number
  destroy(): void
  /** Says that an element the library cannot watch (a canvas, say) was repainted. */
  markChanged(element?: HTMLElement): void
}

export const LiquidGlass: {
  /** Glass elements must be direct children of `root`, and each reads its settings from a JSON `data-config`. */
  init(options: { root: HTMLElement; glassElements: HTMLElement[]; defaults?: Partial<GlassConfig> }): Promise<LiquidGlassInstance>
}
