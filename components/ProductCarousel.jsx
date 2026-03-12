'use client'
import { useRef } from 'react'
import ProductCard from '@/components/ProductCard'

export default function ProductCarousel({ products = [], emptyText = '' }) {
  const trackRef = useRef(null)

  const scrollBy = (direction) => {
    const track = trackRef.current
    if (!track) return
    const amount = Math.round(track.clientWidth * 0.8)
    track.scrollBy({ left: direction * amount, behavior: 'smooth' })
  }

  if (!products.length) {
    if (!emptyText) return null
    return (
      <div style={{ border: '1px dashed var(--border-2)', padding: 24, textAlign: 'center', color: 'var(--text-3)', fontSize: 13 }}>
        {emptyText}
      </div>
    )
  }

  return (
    <div className="product-carousel">
      <button className="carousel-btn left" onClick={() => scrollBy(-1)} aria-label="Scroll left">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="19" y1="12" x2="5" y2="12" />
          <polyline points="12 19 5 12 12 5" />
        </svg>
      </button>
      <div className="carousel-track" ref={trackRef}>
        {products.map((product, i) => (
          <div className="carousel-item" key={product.id || i}>
            <ProductCard product={product} />
          </div>
        ))}
      </div>
      <button className="carousel-btn right" onClick={() => scrollBy(1)} aria-label="Scroll right">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="5" y1="12" x2="19" y2="12" />
          <polyline points="12 5 19 12 12 19" />
        </svg>
      </button>
    </div>
  )
}
