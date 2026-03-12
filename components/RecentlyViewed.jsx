'use client'
import { useEffect, useState } from 'react'
import ProductGrid from '@/components/ProductGrid'
import { useRecentlyViewedStore } from '@/stores/useRecentlyViewedStore'

export default function RecentlyViewed({ excludeId }) {
  const [mounted, setMounted] = useState(false)
  const items = useRecentlyViewedStore((s) => s.items)

  useEffect(() => { setMounted(true) }, [])

  if (!mounted) return null

  const filtered = excludeId ? items.filter((item) => item.id !== excludeId) : items
  if (filtered.length === 0) return null

  return (
    <section className="snitch-home-section snitch-products-section recently-viewed-section">
      <div className="snitch-home-head">
        <div>
          <p className="snitch-home-kicker">Your Browsing History</p>
          <h2 className="snitch-home-title">Recently Viewed</h2>
        </div>
      </div>
      <ProductGrid products={filtered.slice(0, 8)} columns={4} emptyText="" />
    </section>
  )
}
