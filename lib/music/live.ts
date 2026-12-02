'use client'

// One poll for the whole page, shared by the badge and the "On repeat" section, and one clock for "4 min ago".
import { useEffect, useState } from 'react'
import type { Listening } from './lastfm'

const EVERY = 60_000

let latest: Listening | null = null
let clock = 0
let timer = 0
const listeners = new Set<() => void>()

async function poll() {
  clock = Math.floor(Date.now() / 1000)
  try {
    const res = await fetch('/api/music')
    const body: { success?: boolean; data?: Listening } = await res.json()
    if (body.success && body.data) latest = body.data
  } catch (error) {
    // keep showing what is there; the next poll tries again
    console.warn('Could not refresh the music.', error)
  }
  listeners.forEach(update => update())
}

/** The newest listening a poll has brought, or null before the first one. For code that is not a component. */
export const polled = () => latest

/** The listening to show and the time to count "ago" from, starting from what the server rendered. */
export function useListening(initial: Listening) {
  const [, rerender] = useState(0)
  useEffect(() => {
    const update = () => rerender(n => n + 1)
    listeners.add(update)
    if (!clock) clock = Math.floor(Date.now() / 1000)
    update()
    if (!timer) timer = window.setInterval(poll, EVERY)
    return () => {
      listeners.delete(update)
      if (!listeners.size) { window.clearInterval(timer); timer = 0 }
    }
  }, [])
  return { listening: latest ?? initial, now: clock || initial.checkedAt }
}
