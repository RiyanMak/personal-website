import type { Metadata } from 'next'
import { getListening } from '@/lib/music/server'
import Shop from '../components/shop/Shop'
import '../schematic.css'
import './shop.css'

export const metadata: Metadata = {
  title: 'Shop — Riyan Maknojia',
  description: 'Nothing here is for sale. Explore the site to earn coins, then spend them on an avatar, a change to the site or a turn of the capsule machine.',
  alternates: { canonical: '/shop' },
}

export default async function ShopPage() {
  // one way to earn is opening the music badge, which the home page only has when Last.fm answers
  const listening = await getListening()
  return <Shop music={listening !== null} />
}
