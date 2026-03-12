'use client'

import Image from 'next/image'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useCartStore } from '@/stores/useCartStore'
import { getOptimizedImageUrl } from '@/lib/utils/images'
import toast from 'react-hot-toast'

export default function CartDrawer() {
  const [mounted, setMounted] = useState(false)
  const [couponInput, setCouponInput] = useState('')
  const [billing, setBilling] = useState({
    taxEnabled: true,
    taxRate: 18,
    shippingEnabled: true,
    defaultShippingCost: 0,
  })

  const {
    items, isOpen, closeCart,
    removeItem, updateQuantity,
    applyCoupon, removeCoupon, coupon,
    getSubtotal, getDiscountAmount,
  } = useCartStore()

  useEffect(() => {
    setMounted(true)
    const loadBilling = async () => {
      try {
        const res = await fetch('/api/settings/billing')
        const data = await res.json()
        if (res.ok && data.settings) {
          setBilling((prev) => ({ ...prev, ...data.settings }))
        }
      } catch {
        setBilling({
          taxEnabled: true,
          taxRate: 18,
          shippingEnabled: true,
          defaultShippingCost: 0,
        })
      }
    }
    loadBilling()
  }, [])

  useEffect(() => {
    if (!isOpen) return undefined

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        closeCart()
      }
    }

    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [closeCart, isOpen])

  if (!mounted) return null

  const subtotal = getSubtotal()
  const discountAmount = getDiscountAmount()
  const taxableAmount = Math.max(0, subtotal - discountAmount)
  const gst = billing.taxEnabled ? Math.round(taxableAmount * (Number(billing.taxRate || 0) / 100)) : 0
  const shippingCost = billing.shippingEnabled ? Math.max(0, Number(billing.defaultShippingCost || 0)) : 0
  const total = Math.round(taxableAmount + gst + shippingCost)

  const handleApplyCoupon = async () => {
    const result = await applyCoupon(couponInput)
    if (result.success) toast.success(result.message)
    else toast.error(result.message)
    setCouponInput('')
  }

  const fmt = (n) => `Rs. ${Number(n || 0).toLocaleString('en-IN')}`

  return (
    <>
      <div className={`cart-overlay${isOpen ? ' open' : ''}`} onClick={closeCart} />
      <div
        className={`cart-drawer${isOpen ? ' open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="cart-header">
          <div className="cart-header-title">Your Cart ({items.length})</div>
          <button type="button" className="cart-close" onClick={(event) => { event.stopPropagation(); closeCart() }} aria-label="Close cart">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="cart-items">
          {items.length === 0 ? (
            <div className="cart-empty">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
              <div className="cart-empty-title">Your cart is empty</div>
              <div className="cart-empty-sub">Browse our latest drops</div>
              <Link href="/shop" className="catalog-btn-primary" onClick={closeCart}>Shop Now</Link>
            </div>
          ) : (
            items.map((item) => (
              <div key={item.key} className="cart-item">
                <div className="cart-item-img">
                  {item.image ? (
                    <Image src={getOptimizedImageUrl(item.image, { width: 180, height: 240 })} alt={item.name} fill sizes="84px" style={{ objectFit: 'cover' }} />
                  ) : (
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--text-4)" strokeWidth="1">
                      <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                    </svg>
                  )}
                </div>
                <div className="cart-item-info">
                  <div className="cart-item-brand">{item.brand}</div>
                  <div className="cart-item-name">{item.name}</div>
                  {(item.variant?.size || item.variant?.color) ? (
                    <div className="cart-item-variant">
                      {item.variant.size ? `Size: ${item.variant.size}` : null}
                      {item.variant.size && item.variant.color ? ' | ' : null}
                      {item.variant.color ? `Color: ${item.variant.color}` : null}
                    </div>
                  ) : null}
                  <div className="cart-item-actions">
                    <div className="qty-control">
                      <button type="button" className="qty-btn" onClick={() => updateQuantity(item.key, item.quantity - 1)}>-</button>
                      <span className="qty-num">{item.quantity}</span>
                      <button type="button" className="qty-btn" onClick={() => updateQuantity(item.key, item.quantity + 1)}>+</button>
                    </div>
                    <span className="cart-item-price">{fmt(item.price * item.quantity)}</span>
                  </div>
                  <button type="button" className="cart-item-remove" onClick={() => removeItem(item.key)}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="3 6 5 6 21 6" />
                      <path d="M19 6l-1 14H6L5 6" />
                      <path d="M10 11v6" />
                      <path d="M14 11v6" />
                    </svg>
                    Remove
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 ? (
          <div className="cart-footer">
            <div className="coupon-row">
              <input
                className="coupon-input"
                placeholder="Enter coupon code"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleApplyCoupon()}
              />
              <button type="button" className="coupon-btn" onClick={handleApplyCoupon}>Apply</button>
            </div>
            {coupon ? (
              <div style={{ fontSize: 12, color: '#16A34A', marginBottom: 12, display: 'flex', justifyContent: 'space-between' }}>
                <span>Applied: {coupon}</span>
                <button type="button" onClick={removeCoupon} style={{ color: 'var(--text-4)', fontSize: 11, background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit' }}>Remove</button>
              </div>
            ) : null}
            <div className="cart-totals">
              <div className="cart-total-row"><span>Subtotal</span><span>{fmt(subtotal)}</span></div>
              {discountAmount > 0 ? <div className="cart-total-row" style={{ color: '#16A34A' }}><span>Discount</span><span>-{fmt(discountAmount)}</span></div> : null}
              <div className="cart-total-row">
                <span>{billing.taxEnabled ? `Tax (${billing.taxRate}%)` : 'Tax'}</span>
                <span>{billing.taxEnabled ? fmt(gst) : 'Not applied'}</span>
              </div>
              <div className="cart-total-row">
                <span>Shipping</span>
                <span style={{ color: shippingCost === 0 ? '#16A34A' : 'var(--text-2)' }}>
                  {billing.shippingEnabled ? (shippingCost === 0 ? 'Free' : fmt(shippingCost)) : 'Not applied'}
                </span>
              </div>
              <div className="cart-total-row grand"><span>Total</span><span>{fmt(total)}</span></div>
            </div>
            <Link href="/checkout" onClick={closeCart} style={{ textDecoration: 'none' }}>
              <button type="button" className="checkout-btn">
                <span>Proceed to Checkout</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </button>
            </Link>
          </div>
        ) : null}
      </div>
    </>
  )
}
