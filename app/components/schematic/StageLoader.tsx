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
  const [Stage, setStage] = useState<ComponentType<{ onLost: () => void }> | null>(null)
  const [lost, setLost] = useState(false)

  useEffect(() => {
    // a browser that says it could only draw this badly keeps the text page
    if (!document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true })) return
    let cancelled = false
    import('./Stage').then(module => { if (!cancelled) setStage(() => module.default) }, fallBack)
    return () => { cancelled = true }
  }, [])

  // Taking the stage away also undoes everything it did to the page.
  const onLost = () => {
    fallBack(new Error('the graphics context was lost'))
    setLost(true)
  }

  return Stage && !lost ? <Guard><Stage onLost={onLost} /></Guard> : null
}
