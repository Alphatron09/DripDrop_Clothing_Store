'use client'
import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import ProductGrid from '@/components/ProductGrid'
import StorefrontShell from '@/components/StorefrontShell'
import RecentlyViewed from '@/components/RecentlyViewed'
import ProductReviews from '@/components/ProductReviews'
import Breadcrumb from '@/components/Breadcrumb'
import { useCartStore } from '@/stores/useCartStore'
import { useWishlistStore } from '@/stores/useWishlistStore'
import { useRecentlyViewedStore } from '@/stores/useRecentlyViewedStore'
import { getOptimizedImageUrl } from '@/lib/utils/images'
import toast from 'react-hot-toast'

function AccordionSection({ title, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="pdp-accordion">
      <button type="button" className={`pdp-accordion-head${open ? ' open' : ''}`} onClick={() => setOpen(!open)}>
        <span>{title}</span>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" style={{ transform: open ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s' }}>
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {open && <div className="pdp-accordion-body">{children}</div>}
    </div>
  )
}

export default function ProductDetailClient({ product, relatedProducts = [] }) {
  const addItem = useCartStore((s) => s.addItem)
  const toggleWishlist = useWishlistStore((s) => s.toggleItem)
  const isWishlisted = useWishlistStore((s) => s.hasItem(product?.id))
  const addToRecentlyViewed = useRecentlyViewedStore((s) => s.addProduct)

  const [notifyEmail, setNotifyEmail] = useState('')
  const [notifySubmitting, setNotifySubmitting] = useState(false)
  const [notifySuccess, setNotifySuccess] = useState(false)

  const [isZoomed, setIsZoomed] = useState(false)
  const [zoomPos, setZoomPos] = useState({ x: 50, y: 50 })
  const zoomRef = useRef(null)

  useEffect(() => {
    if (product) addToRecentlyViewed(product)
  }, [product, addToRecentlyViewed])

  const imageList = useMemo(() => {
    const items = Array.isArray(product?.images) ? product.images : []
    if (!items.length && product?.image) return [product.image]
    return items
  }, [product])

  const [activeImage, setActiveImage] = useState(imageList[0] || product?.image || '')
  const [selectedSize, setSelectedSize] = useState('')
  const variants = useMemo(() => (Array.isArray(product?.variants) ? product.variants : []), [product?.variants])

  const sizeStock = useMemo(() => {
    const map = new Map()
    variants.forEach((variant) => {
      if (!variant?.size) return
      map.set(variant.size, Number(variant.stock || 0))
    })
    return map
  }, [variants])

  const sizes = useMemo(() => {
    const fromVariants = Array.from(sizeStock.keys())
    if (fromVariants.length) return fromVariants
    return Array.isArray(product?.sizes) ? product.sizes : []
  }, [sizeStock, product])

  const hasSelectableSizes = useMemo(() => {
    const meaningfulSizes = sizes.filter((size) => size && size !== 'ONE SIZE')
    return meaningfulSizes.length > 0
  }, [sizes])

  const selectedVariant = useMemo(() => {
    if (!variants.length) return null
    if (!hasSelectableSizes && variants.length === 1) return variants[0]
    if (!selectedSize) return null
    return variants.find((variant) => variant.size === selectedSize) || null
  }, [hasSelectableSizes, selectedSize, variants])

  const displayPrice = selectedVariant?.price || product?.price || 0
  const hasDiscount = Boolean(product?.originalPrice && product.originalPrice > displayPrice)
  const activeStock = selectedVariant
    ? Number(selectedVariant.stock || 0)
    : (hasSelectableSizes
      ? (selectedSize ? Number(sizeStock.get(selectedSize) || 0) : -1)
      : Number(product?.stockQuantity || 999))
  const inStock = activeStock !== 0 && activeStock !== -1

  const handleAddToCart = () => {
    if (hasSelectableSizes && !selectedSize) {
      toast.error('Select a size first')
      return
    }
    if (!inStock) {
      toast.error('Selected size is out of stock')
      return
    }

    addItem(
      { ...product, price: displayPrice },
      {
        size: hasSelectableSizes ? selectedSize || undefined : undefined,
        variantId: selectedVariant?.id || product?.defaultVariantId,
      }
    )
    toast.success('Added to bag')
  }

  const handleWishlist = () => {
    const added = toggleWishlist({
      ...product,
      defaultVariantId: selectedVariant?.id || product?.defaultVariantId || null,
      defaultVariantSize: selectedVariant?.size || selectedSize || product?.defaultVariantSize || null,
    })
    toast.success(added ? 'Saved to wishlist' : 'Removed from wishlist')
  }

  const handleNotifyMe = async () => {
    if (!notifyEmail || !notifyEmail.includes('@')) {
      toast.error('Enter a valid email')
      return
    }
    setNotifySubmitting(true)
    try {
      const res = await fetch('/api/stock-notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: notifyEmail,
          productId: product.id,
          variantSize: selectedSize || null,
        }),
      })
      const data = await res.json()
      if (res.ok) {
        toast.success(data.message || 'Subscribed!')
        setNotifySuccess(true)
      } else {
        toast.error(data.error || 'Failed to subscribe')
      }
    } catch {
      toast.error('Failed to subscribe')
    } finally {
      setNotifySubmitting(false)
    }
  }

  const handleZoomMove = useCallback((e) => {
    if (!zoomRef.current || !isZoomed) return
    const rect = zoomRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setZoomPos({ x, y })
  }, [isZoomed])

  const handleZoomToggle = useCallback(() => setIsZoomed((prev) => !prev), [])
  const handleZoomLeave = useCallback(() => setIsZoomed(false), [])

  const breadcrumbs = [
    { label: 'Home', href: '/' },
    { label: 'Shop', href: '/shop' },
    ...(product?.category ? [{ label: product.category.charAt(0).toUpperCase() + product.category.slice(1), href: `/shop?category=${product.category}` }] : []),
    { label: product?.name || 'Product' },
  ]

  return (
    <StorefrontShell>
      <Breadcrumb items={breadcrumbs} />

      <section className="pdp-wrap">
        <div className="pdp-gallery">
          {imageList.length > 1 && (
            <div className="pdp-thumbs-vertical">
              {imageList.map((image) => (
                <button
                  type="button"
                  key={image}
                  className={`pdp-thumb${activeImage === image ? ' active' : ''}`}
                  onClick={() => setActiveImage(image)}
                >
                  <Image
                    src={getOptimizedImageUrl(image, { width: 260, height: 340 })}
                    alt="Thumbnail"
                    width={130}
                    height={170}
                    sizes="64px"
                    quality={60}
                  />
                </button>
              ))}
            </div>
          )}

          <div
            ref={zoomRef}
            className={`pdp-main-image pdp-zoom-container${isZoomed ? ' zoomed' : ''}`}
            onClick={handleZoomToggle}
            onMouseMove={handleZoomMove}
            onMouseLeave={handleZoomLeave}
          >
            {activeImage ? (
              <Image
                src={getOptimizedImageUrl(activeImage, { width: 1200, height: 1500 })}
                alt={product?.name || 'Product image'}
                width={1000}
                height={1300}
                sizes="(max-width: 1024px) 100vw, 50vw"
                priority
                quality={74}
                style={isZoomed ? {
                  transform: 'scale(2)',
                  transformOrigin: `${zoomPos.x}% ${zoomPos.y}%`,
                } : undefined}
              />
            ) : (
              <div className="pdp-image-fallback">No image</div>
            )}
          </div>
        </div>

        <div className="pdp-info">
          <div className="pdp-name-price">
            <h1 className="pdp-title">{product?.name}</h1>
            <div className="pdp-price-row">
              <span className="pdp-price">₹{Number(displayPrice || 0).toLocaleString('en-IN')}</span>
              {hasDiscount && (
                <span className="pdp-price-old">₹{Number(product.originalPrice).toLocaleString('en-IN')}</span>
              )}
            </div>
          </div>

          {hasSelectableSizes && (
            <div className="pdp-section">
              <div className="pdp-section-head">
                <span>Size</span>
                <Link href="/size-guide" className="pdp-size-guide-link">Size Guide</Link>
              </div>
              <div className="pdp-sizes">
                {sizes.map((size) => {
                  const stock = Number(sizeStock.get(size) || 0)
                  const disabled = stock <= 0
                  return (
                    <button
                      type="button"
                      key={size}
                      className={`pdp-size${selectedSize === size ? ' active' : ''}`}
                      onClick={() => { setSelectedSize(size); setNotifySuccess(false) }}
                      disabled={disabled}
                    >
                      {size}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {!inStock && selectedSize && !notifySuccess ? (
            <div className="notify-me-box">
              <p className="notify-me-label">Get notified when this size is back</p>
              <div className="notify-me-row">
                <input
                  className="form-input"
                  type="email"
                  placeholder="Enter your email"
                  value={notifyEmail}
                  onChange={(e) => setNotifyEmail(e.target.value)}
                />
                <button
                  type="button"
                  className="notify-me-btn"
                  onClick={handleNotifyMe}
                  disabled={notifySubmitting}
                >
                  {notifySubmitting ? 'Saving...' : 'Notify Me'}
                </button>
              </div>
            </div>
          ) : null}

          {notifySuccess && !inStock ? (
            <div className="notify-me-success">We will notify you when this item is back in stock.</div>
          ) : null}

          <button type="button" className="pdp-add" onClick={handleAddToCart} disabled={!inStock}>
            ADD TO BAG
          </button>

          <button
            type="button"
            className="pdp-wishlist-btn"
            onClick={handleWishlist}
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill={isWishlisted ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
            {isWishlisted ? 'SAVED TO WISHLIST' : 'SAVE TO WISHLIST'}
          </button>

          <div className="pdp-accordions">
            <AccordionSection title="Product Details" defaultOpen>
              {product?.description && <p>{product.description}</p>}
              {(product?.fabricCare || product?.fabric) && <p><strong>Fabric:</strong> {product.fabricCare || product.fabric}</p>}
              {product?.care && <p><strong>Care:</strong> {product.care}</p>}
            </AccordionSection>
            <AccordionSection title="Delivery & Returns">
              <p>Free standard delivery on orders above ₹999.</p>
              <p>Easy 7-day returns on all products. Items must be unused with original tags attached.</p>
            </AccordionSection>
          </div>
        </div>
      </section>

      <ProductReviews productId={product?.id} />

      <section className="pdp-related">
        <h2 className="pdp-related-title">YOU MAY ALSO LIKE</h2>
        <ProductGrid products={relatedProducts} columns={5} emptyText="No related products yet." />
      </section>

      <RecentlyViewed excludeId={product?.id} />

      <div className="pdp-sticky-cta">
        <button type="button" className="pdp-add" onClick={handleAddToCart} disabled={!inStock}>
          ADD TO BAG · ₹{Number(displayPrice || 0).toLocaleString('en-IN')}
        </button>
      </div>
    </StorefrontShell>
  )
}
