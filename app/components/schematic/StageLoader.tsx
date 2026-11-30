'use client'

// Loads the 3D after the page has painted. If it cannot load or cannot start, the page goes back to its text layout.

import { Component, useEffect, useState, type ComponentType, type ReactNode } from 'react'

const fallBack = (error: unknown) => {
  console.warn('The 3D stage could not start; showing the page without it.', error)
  document.documentElement.classList.remove('live')
}

class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error: unknown) { fallBack(error) }
  render() { return this.state.failed ? null : this.props.children }
}

export default function StageLoader() {
  const [Stage, setStage] = useState<ComponentType | null>(null)

  useEffect(() => {
    if (!document.createElement('canvas').getContext('webgl2')) return
    let cancelled = false
    import('./Stage').then(module => { if (!cancelled) setStage(() => module.default) }, fallBack)
    return () => { cancelled = true }
  }, [])

  return Stage ? <Guard><Stage /></Guard> : null
}
