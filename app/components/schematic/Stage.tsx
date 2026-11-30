'use client'

// The one canvas, fixed behind the page, and the one frame loop: Lenis, then the engine, then three.js.

import { Canvas, advance, useThree } from '@react-three/fiber'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { useEffect, useRef, useState } from 'react'
import { createEngine, type Engine } from '@/lib/schematic/engine'
import { createRenderer, type Renderer } from '@/lib/schematic/renderer'

gsap.registerPlugin(ScrollTrigger)

const FRAMES_KEPT = 240

// In-page links glide with the same easing as the wheel, then put the focus where they went.
function followLinks(engine: Engine, lenis: Lenis | null, reduce: boolean) {
  const onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const id = (e.target as Element).closest?.('a[href^="#"]')?.getAttribute('href')?.slice(1)
    if (!id) return
    const y = engine.positionOf(id)
    if (y === null) return
    e.preventDefault()
    const heading = document.getElementById(id)?.querySelector<HTMLElement>('h2')
    const arrive = () => heading?.focus({ preventScroll: true })
    if (lenis) {
      lenis.scrollTo(y, { onComplete: arrive })
    } else {
      window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' })
      window.setTimeout(arrive, reduce ? 60 : 900)
    }
  }
  document.addEventListener('click', onClick)
  return () => document.removeEventListener('click', onClick)
}

function Driver({ renderer }: { renderer: Renderer }) {
  const size = useThree(state => state.size)
  const engine = useRef<Engine | null>(null)

  useEffect(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const fine = matchMedia('(pointer: fine)').matches
    const current = createEngine(renderer, { reduce, fine })
    engine.current = current
    // Wheel smoothing for mice only. 0.128 per frame at 60 Hz is the prototype's 130 ms time constant.
    const lenis = !reduce && fine ? new Lenis({ lerp: 0.128 }) : null
    lenis?.on('scroll', ScrollTrigger.update)
    const tick = (time: number) => {
      const start = performance.now()
      lenis?.raf(time * 1000)
      current.frame(time)
      advance(time)
      const frames = window.__sch?.frameMs
      if (frames) {
        frames.push(performance.now() - start)
        if (frames.length > FRAMES_KEPT) frames.shift()
      }
    }
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    const unfollow = followLinks(current, lenis, reduce)
    return () => {
      unfollow()
      gsap.ticker.remove(tick)
      lenis?.destroy()
      current.destroy()
      engine.current = null
    }
  }, [renderer])

  useEffect(() => {
    renderer.resize(size.width, size.height)
    engine.current?.resize()
  }, [renderer, size])

  return (
    <>
      <primitive object={renderer.background} attach="background" />
      <primitive object={renderer.group} />
    </>
  )
}

export default function Stage({ onLost }: { onLost: () => void }) {
  const [renderer] = useState(createRenderer)
  useEffect(() => () => renderer.dispose(), [renderer])
  return (
    <Canvas
      id="scene"
      aria-hidden
      orthographic
      flat
      linear
      legacy
      frameloop="never"
      dpr={[1, window.innerWidth < 720 ? 1.5 : 2]}
      gl={{ antialias: true, alpha: false }}
      camera={{ position: [0, 0, 10], zoom: 1, near: 0, far: 100 }}
      style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }}
      onCreated={({ gl }) => gl.domElement.addEventListener('webglcontextlost', onLost, { once: true })}
    >
      <Driver renderer={renderer} />
    </Canvas>
  )
}
