'use client'

// Pays shop coins for exploring the home page. It draws nothing: the count in the top bar is what shows it.
import { useEffect } from 'react'
import { STOPS } from '@/lib/schematic/content'
import { DID } from '@/lib/schematic/dom'
import { explore } from '@/lib/shop/explore'
import { award, getShop, today } from '@/lib/shop/store'

const LOOK_EVERY = 0.5 // seconds between looks at where the reader is

export default function Earner() {
  useEffect(() => {
    // the page says when the reader did one of the other things that pay (see `did` in lib/schematic/dom.ts)
    const onDid = (event: Event) => { if (event instanceof CustomEvent && typeof event.detail === 'string') award(event.detail) }
    addEventListener(DID, onDid)

    let dwell: Record<string, number> = {}
    const timer = setInterval(() => {
      if (document.hidden) return
      const day = today(), { earned } = getShop()
      for (const { id } of STOPS) {
        if (earned[id] === day) continue
        const box = document.getElementById(id)?.getBoundingClientRect()
        if (!box) continue
        const now = explore(dwell[id] ?? 0, box.top, box.bottom, innerHeight, LOOK_EVERY)
        dwell = { ...dwell, [id]: now.dwell }
        if (now.done) award(id)
      }
    }, LOOK_EVERY * 1000)

    return () => {
      removeEventListener(DID, onDid)
      clearInterval(timer)
    }
  }, [])
  return null
}
