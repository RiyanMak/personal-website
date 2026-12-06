declare module "*.css"

// Read-only handle the home page's 3D stage exposes, for the tests.
interface SchematicDebug {
  ready: boolean
  stops: string[]
  stopY(id: string, q: number): number
  deckY(p: number): number
  cards(): { x: number; y: number; flipped: boolean }[]
  /** CPU time of the last 240 frames, in milliseconds. */
  frameMs: number[]
}

interface Window {
  __sch?: SchematicDebug
}