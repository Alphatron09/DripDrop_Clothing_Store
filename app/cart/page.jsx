'use client'

import Link from 'next/link'
import { useCartStore } from '@/stores/useCartStore'
import StorefrontShell from '@/components/StorefrontShell'

export default function CartPage() {
  const { items } = useCartStore()

  return (
    <StorefrontShell>
      <section className="cart-page">
        <h1>Your Cart</h1>
        {items.length === 0 ? (
          <div className="empty-state">
            <h3>Your cart is empty</h3>
            <p>Browse our latest drops</p>
            <Link href="/shop" className="catalog-btn-primary">Shop Now</Link>
          </div>
        ) : (
          <div className="cart-page-list">
            {items.map((item) => (
              <div key={item.key} className="cart-page-item">
                <div>
                  <strong>{item.name}</strong>
                  <p>{item.brand}</p>
                  {item.variant?.size ? <small>Size: {item.variant.size}</small> : null}
                </div>
                <div>Qty: {item.quantity}</div>
                <div>Rs. {(Number(item.price || 0) * Number(item.quantity || 0)).toLocaleString('en-IN')}</div>
              </div>
            ))}
            <Link href="/checkout" className="catalog-btn-primary">Proceed to Checkout</Link>
          </div>
        )}
      </section>
    </StorefrontShell>
  )
}
