'use client'

// The canvas behind the word. The effect is fetched only as the section comes near, and runs only while it is on
// screen. If it cannot run, the section keeps its written word.

import { useEffect, useRef } from 'react'
import type { Awards } from '@/lib/schematic/awards'

export default function AwardsStage() {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const node = canvas.current
    const section = node?.closest('section')
    if (!node || !section) return
    let effect: Awards | null = null
    let visible = false
    let gone = false

    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      near.disconnect()
      Promise.all([import('@/lib/schematic/awards'), document.fonts.ready]).then(([{ createAwards }]) => {
        if (gone) return
        effect = createAwards(node, {
          still: matchMedia('(prefers-reduced-motion: reduce)').matches,
          onLost: () => section.classList.remove('drawn'),
        })
        if (!effect) return
        section.classList.add('drawn')
        effect.show(visible)
      }).catch(error => console.warn('The Awards effect could not load.', error))
    }, { rootMargin: '100% 0px' })
    const onScreen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      effect?.show(visible)
    })
    near.observe(section)
    onScreen.observe(section)

    return () => {
      gone = true
      near.disconnect()
      onScreen.disconnect()
      effect?.destroy()
      section.classList.remove('drawn')
    }
  }, [])

  return <canvas ref={canvas} />
}
