'use client'

// The avatar the visitor wears, in the corner of the screen. On the home page it only shows up once they have been to
// the shop. What it does is in Pal.tsx, which is only fetched for a visitor who has a companion.
import { lazy, Suspense } from 'react'
import type { Listening } from '@/lib/music/lastfm'
import { useShop } from '@/lib/shop/store'

const Pal = lazy(() => import('./Pal'))

interface Props {
  home?: boolean
  /** The home page's music, for the avatar to notice. */
  listening?: Listening | null
}

export default function Companion({ home = false, listening = null }: Props) {
  const shop = useShop()
  if (home && !shop.visited) return null
  return <Suspense fallback={null}><Pal home={home} listening={listening} /></Suspense>
}
