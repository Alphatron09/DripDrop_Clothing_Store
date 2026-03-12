'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import StorefrontShell from '@/components/StorefrontShell'
import { useWishlistStore } from '@/stores/useWishlistStore'
import { useCartStore } from '@/stores/useCartStore'
import toast from 'react-hot-toast'

export default function WishlistPage() {
  const router = useRouter()
  const items = useWishlistStore((s) => s.items)
  const removeItem = useWishlistStore((s) => s.removeItem)
  const clearWishlist = useWishlistStore((s) => s.clearWishlist)
  const addItem = useCartStore((s) => s.addItem)

  const moveToCart = (item) => {
    if (!item.defaultVariantId) {
      router.push(`/product/${item.slug || item.id}`)
      return
    }

    addItem(
      item,
      {
        size: item.defaultVariantSize || undefined,
        variantId: item.defaultVariantId,
      }
    )
    toast.success('Added to cart')
  }

  return (
    <StorefrontShell>
      <section style={{ padding: '40px 0 80px' }}>
        <div className="catalog-head">
          <div>
            <p className="catalog-kicker">Saved Items</p>
            <h1 className="catalog-title">Your Wishlist</h1>
            <p className="catalog-subtitle">Keep products here until you are ready to buy them.</p>
          </div>
          {items.length > 0 ? (
            <button className="catalog-btn-secondary" type="button" onClick={clearWishlist}>Clear wishlist</button>
          ) : null}
        </div>

        {items.length === 0 ? (
          <div className="empty-state">
            <h3>Your wishlist is empty</h3>
            <p>Save products from the catalog or product page to compare them later.</p>
            <Link href="/shop" className="catalog-btn-primary">Browse Products</Link>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 18 }}>
            {items.map((item) => (
              <article
                key={item.id}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '120px minmax(0, 1fr)',
                  gap: 20,
                  alignItems: 'center',
                  padding: 20,
                  border: '1px solid var(--border)',
                  background: 'var(--card)',
                }}
              >
                <Link href={`/product/${item.slug || item.id}`} style={{ display: 'block', position: 'relative', width: 120, height: 150, background: 'var(--bg-2)' }}>
                  {item.image ? (
                    <Image src={item.image} alt={item.name} fill sizes="120px" style={{ objectFit: 'cover' }} />
                  ) : null}
                </Link>

                <div>
                  <div style={{ fontSize: 11, color: 'var(--gold)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 6 }}>{item.brand}</div>
                  <Link href={`/product/${item.slug || item.id}`} style={{ color: 'var(--text)', fontSize: 20, fontWeight: 600, textDecoration: 'none' }}>
                    {item.name}
                  </Link>
                  <div style={{ marginTop: 10, display: 'flex', gap: 10, alignItems: 'baseline', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 18, fontWeight: 600, color: 'var(--text)' }}>
                      Rs. {Number(item.price || 0).toLocaleString('en-IN')}
                    </span>
                    {item.originalPrice && item.originalPrice > item.price ? (
                      <span style={{ fontSize: 14, color: 'var(--text-4)', textDecoration: 'line-through' }}>
                        Rs. {Number(item.originalPrice).toLocaleString('en-IN')}
                      </span>
                    ) : null}
                  </div>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
                    <button className="btn-primary" type="button" onClick={() => moveToCart(item)}>
                      <span>{item.defaultVariantId ? 'Move to Cart' : 'Select Size'}</span>
                    </button>
                    <button className="btn-ghost" type="button" onClick={() => removeItem(item.id)}>Remove</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </StorefrontShell>
  )
}
