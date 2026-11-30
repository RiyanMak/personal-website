'use client'

import { useEffect, useSyncExternalStore, type CSSProperties } from 'react'

const ACCENTS = [
  { id: 'purple', name: 'Purple', swatch: '#a678ff' },
  { id: 'red', name: 'Red', swatch: '#ff4b3e' },
  { id: 'blue', name: 'Blue', swatch: '#4f7dff' },
] as const

// The boot script in the layout picks one at random before first paint. The 3D stage listens for the same event.
function setAccent(id: string) {
  document.documentElement.dataset.accent = id
  window.dispatchEvent(new Event('accent'))
}

function subscribe(onChange: () => void) {
  window.addEventListener('accent', onChange)
  return () => window.removeEventListener('accent', onChange)
}

const current = () => document.documentElement.dataset.accent ?? 'purple'

export default function AccentSwitch() {
  const accent = useSyncExternalStore(subscribe, current, () => 'purple')

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as Element).closest?.('input, textarea')) return
      const next = ACCENTS[Number(e.key) - 1]
      if (next) setAccent(next.id)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="accents" role="group" aria-label="Accent colour">
      <span className="label" aria-hidden="true">Accent</span>
      {ACCENTS.map(a => (
        <button key={a.id} type="button" data-accent={a.id} style={{ '--sw': a.swatch } as CSSProperties} aria-pressed={accent === a.id} onClick={() => setAccent(a.id)}>
          <span className="sr">{a.name}</span>
        </button>
      ))}
    </div>
  )
}
