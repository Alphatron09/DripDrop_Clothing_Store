'use client'
import Link from 'next/link'
import Image from 'next/image'
import { memo } from 'react'
import { useWishlistStore } from '@/stores/useWishlistStore'
import { getOptimizedImageUrl } from '@/lib/utils/images'
import toast from 'react-hot-toast'

function ProductCard({ product }) {
  const toggleWishlist = useWishlistStore((state) => state.toggleItem)
  const isWishlisted = useWishlistStore((state) => state.hasItem(product?.id))
  const primaryImage = product?.image || product?.images?.[0] || ''

  const handleWishlist = (event) => {
    event.preventDefault()
    event.stopPropagation()
    const added = toggleWishlist(product)
    toast.success(added ? 'Saved to wishlist' : 'Removed from wishlist')
  }

  return (
    <Link href={`/product/${product.slug || product.id}`} className="product-card">
      <div className="product-card-media">
        {primaryImage ? (
          <Image
            src={getOptimizedImageUrl(primaryImage, { width: 900, height: 1200 })}
            alt={product.name}
            className="product-card-img"
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            quality={68}
          />
        ) : (
          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-4)', fontSize: 12 }}>NO IMAGE</div>
        )}
        <button
          type="button"
          onClick={handleWishlist}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
          className="product-card-heart"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill={isWishlisted ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
        </button>
      </div>

      <div className="product-card-info">
        <div className="product-card-name">{product.name}</div>
        <div className="product-card-pricing">
          <span className="product-price">₹{product.price?.toLocaleString('en-IN')}</span>
        </div>
      </div>
    </Link>
  )
}

export default memo(ProductCard)
