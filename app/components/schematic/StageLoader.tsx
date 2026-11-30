'use client'

// Loads the 3D after the page has painted. If it cannot load or cannot start, the page goes back to its text layout.

import { Component, useEffect, useState, type ComponentType, type ReactNode } from 'react'

// Back to the text layout. The pinned sections shorten when that happens, so the reader's section is put back in view.
const fallBack = (error: unknown) => {
  console.warn('The 3D stage could not start; showing the page without it.', error)
  const root = document.documentElement
  root.classList.remove('entrance') // never leave the page covered
  delete root.dataset.entrance
  if (!root.classList.contains('live')) return
  const middle = innerHeight / 2
  const reading = [...document.querySelectorAll('main > section, main > .shots')].find(section => {
    const box = section.getBoundingClientRect()
    return box.top <= middle && box.bottom > middle
  })
  root.classList.remove('live')
  if (scrollY > 0) reading?.scrollIntoView()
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
    document.documentElement.dataset.app = 'ran' // from here on, a script that fails to load is handled by the code
    // a browser that says it could only draw this badly keeps the text page
    if (!document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true })) {
      if (document.documentElement.classList.contains('live')) fallBack(new Error('no graphics context'))
      return
    }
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
