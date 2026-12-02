'use client'

// One avatar on a canvas, kept painted by the loop in lib/shop/pets.ts.
import { useEffect, useRef, type CSSProperties } from 'react'
import type { Mood } from '@/lib/shop/mood'
import { repaintPets, watchPet } from '@/lib/shop/pets'

interface Props {
  /** Which avatar, by its id in lib/shop/catalog.ts. */
  id: string
  className?: string
  style?: CSSProperties
  /** Told after every repaint. The glass case needs to know, since nothing else reports a canvas changing. */
  painted?: (canvas: HTMLCanvasElement) => void
  /** What the page is telling this avatar, asked on every frame (lib/shop/mood.ts). Only the one in the corner has it. */
  mood?: () => Mood
}

export default function Pet({ id, className = 'sh-pet', style, painted, mood }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  // the loop reads these through refs, so a new avatar or callback needs no new subscription
  const shown = useRef(id), told = useRef(painted)
  useEffect(() => {
    shown.current = id
    told.current = painted
    repaintPets()
  }, [id, painted])
  useEffect(() => {
    const el = canvas.current
    return el ? watchPet(el, () => shown.current, () => told.current?.(el), mood) : undefined
  }, [mood])
  return <canvas ref={canvas} className={className} style={style} aria-hidden="true" />
}
