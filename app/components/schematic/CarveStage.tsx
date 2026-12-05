'use client'

// The wall at the end of the page, pinned over the contact block (lib/schematic/carve.ts). The effect is fetched only as
// the ending comes near, and runs only while it is on screen. If it cannot run, the page ends on the plain block again.

import { useEffect, useRef } from 'react'
import type { Carve, Cursor } from '@/lib/schematic/carve'
import { contactY } from '@/lib/schematic/dom'

export default function CarveStage() {
  const holder = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const node = holder.current, ending = node?.parentElement, contact = ending?.querySelector<HTMLElement>('#contact')
    const canvas = node?.querySelector('canvas'), tag = node?.querySelector<HTMLElement>('.carve-tag')
    if (!node || !ending || !contact || !canvas || !tag) return
    let effect: Carve | null = null
    let visible = false
    let gone = false
    // a link straight to the block lands with the wall open; a reload or a step back keeps its place
    const opened = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    const deep = location.hash === '#contact' && opened?.type === 'navigate'

    // Followed from the start of the page, so the hole starts where a cursor that has rested since then is; a wheel
    // shows where it is too. A finger has no cursor: after a touch, the wall waits for the end to let a tap through.
    const cursor: Cursor = { x: 0, y: 0, known: false, touch: !matchMedia('(pointer: fine)').matches }
    const point = (event: PointerEvent | WheelEvent) => {
      cursor.touch = 'pointerType' in event && event.pointerType === 'touch'
      if (cursor.touch) return
      cursor.x = event.clientX
      cursor.y = event.clientY
      cursor.known = true
    }

    const flat = () => {
      effect?.destroy()
      effect = null
      ending.classList.remove('drawn')
      ending.classList.add('flat')
    }
    // The block waits under the wall only where the wall is laid out (app/schematic.css leaves short windows without
    // it), and only whole: it has to fit on the screen at its smallest, which zoomed far in it may not.
    const fits = () => node.offsetHeight > 0 && contact.offsetHeight <= parseFloat(getComputedStyle(contact).minHeight) + 1
    // The wall hides the block's links, so a keyboard that reaches one goes to the end, where nothing is in front of it.
    // A click through the hole is already looking at what it clicks, and stays where it is.
    const reveal = (event: FocusEvent) => {
      const keyed = event.target instanceof Element && event.target.matches(':focus-visible')
      if (keyed && ending.classList.contains('drawn') && scrollY < contactY() - 1) scrollTo(0, contactY())
    }

    const near = new IntersectionObserver(entries => {
      if (!entries.at(-1)?.isIntersecting) return
      near.disconnect()
      Promise.all([import('@/lib/schematic/carve'), document.fonts.ready]).then(([{ createCarve }]) => {
        if (gone) return
        if (!fits()) return flat()
        effect = createCarve(canvas, { ending, tag, cursor, onLost: flat })
        if (!effect) return flat()
        ending.classList.add('drawn')
        if (deep && contact.getBoundingClientRect().top < innerHeight) scrollTo(0, contactY()) // still where it landed
        effect.show(visible)
      }).catch(error => {
        console.warn('The ending could not load.', error)
        flat()
      })
    }, { rootMargin: '100% 0px' })
    const onScreen = new IntersectionObserver(entries => {
      visible = entries.at(-1)?.isIntersecting ?? false
      effect?.show(visible)
    })
    // the block can stop fitting later: the window gets smaller, or the text larger
    const resized = new ResizeObserver(() => { if (effect && !fits()) flat() })
    near.observe(node)
    onScreen.observe(node)
    resized.observe(contact)
    contact.addEventListener('focusin', reveal)
    addEventListener('pointermove', point, { capture: true, passive: true })
    addEventListener('pointerdown', point, { capture: true, passive: true })
    addEventListener('wheel', point, { capture: true, passive: true })

    return () => {
      gone = true
      near.disconnect()
      onScreen.disconnect()
      resized.disconnect()
      contact.removeEventListener('focusin', reveal)
      removeEventListener('pointermove', point, { capture: true })
      removeEventListener('pointerdown', point, { capture: true })
      removeEventListener('wheel', point, { capture: true })
      effect?.destroy()
      ending.classList.remove('drawn', 'flat')
    }
  }, [])

  return (
    <div className="carve" aria-hidden="true" ref={holder}>
      <canvas />
      <p className="carve-tag label"><span lang="ja">茈</span>Hollow · Purple</p>
    </div>
  )
}
