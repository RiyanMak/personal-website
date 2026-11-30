// The stops that draw, in page order.
import ares from './ares'
import bsg from './bsg'
import carerelay from './carerelay'
import headai from './headai'
import leading from './leading'
import offduty from './offduty'
import type { SceneDef } from './types'
import yolo from './yolo'

export const SCENES: SceneDef[] = [carerelay, ares, bsg, headai, yolo, leading, offduty]
