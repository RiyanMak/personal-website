'use client'

// The link to the shop in the top bar, with the visitor's coins. The count gives a small kick whenever it changes.
import { SITE } from '@/lib/schematic/content'
import { useShop } from '@/lib/shop/store'

export default function ShopLink() {
  const { coins } = useShop()
  return (
    <a className="sh-link" href={SITE.shop} aria-label={`Shop, ${coins} coins`}>
      <span className="sh-word">Shop</span>
      <span className="sh-count" key={coins} aria-hidden="true">{coins}</span>
    </a>
  )
}
