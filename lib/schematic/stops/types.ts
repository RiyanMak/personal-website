// The contract one stop's scene meets. Its text lives in ../content.ts; this is only its drawing.
// design/prototypes/schematic/SCENE_RULES.md describes the space, the visual language and the drawing calls.

import type { StopId } from '../content'
import type { Vec3 } from '../kit'

/** A label pinned to a point in the world. */
export interface Tag {
  t: string
  at: Vec3
  /** Links the label to a value `draw` returns; the label brightens while it is above 0. */
  id?: string
  /** A short accent-coloured suffix. */
  note?: string
  /** Styles a label for a wire, in lower case. */
  wire?: boolean
  /** Anchor, as percentages of the label's own size. Default '-50%', '-100%': centred above its point. */
  ax?: string
  ay?: string
  /** Hidden until this scroll position, for something drawn later. */
  from?: number
  /** Hidden while true: a scene can set it every frame, for a label that goes out of sight. */
  hidden?: boolean
}

export interface CameraPose {
  x: number
  z: number
  /** Degrees. */
  az: number
  el: number
  dist: number
  y?: number
  /** Where the target sits on screen, as fractions. */
  cx?: number
  cy?: number
  /** Centre and radius squared of the light. */
  lx?: number
  lz?: number
  lr2?: number
}

export interface SceneDef {
  id: StopId
  /** Where each next caption takes over, 0 to 1. One fewer than the captions. */
  stepAt: number[]
  /** Where each legend chip lights, in the order of the copy's legend. */
  legendAt: number[]
  tags: Tag[]
  /** x0, x1, z0, z1 of the floor dot grid. */
  floor: [number, number, number, number]
  /** Top of the first node: the wire from the previous system arrives here. */
  entry: Vec3
  /** Floor under the last node: the wire to the next system leaves from here. */
  exit: Vec3
  /** 0 to 0.6: how much of the deep colour comes back behind this stop. */
  warm?: number
  camera(q: number, phone: boolean): CameraPose
  /** Draws everything for scroll position q (0 to 1) at t seconds, and returns each tag id's state, 0 to 1. */
  draw(q: number, t: number): Record<string, number>
}
