'use client'

import Image from 'next/image'
import { useEffect, useMemo, useState } from 'react'
import { useCartStore } from '@/stores/useCartStore'
import { getOptimizedImageUrl } from '@/lib/utils/images'
import toast from 'react-hot-toast'

export default function QuickViewModal({ product, isOpen, onClose }) {
  const addItem = useCartStore((state) => state.addItem)
  const [loading, setLoading] = useState(false)
  const [detail, setDetail] = useState(null)
  const [activeImage, setActiveImage] = useState('')
  const [selectedSize, setSelectedSize] = useState('')

  useEffect(() => {
    const productRef = product?.slug || product?.id
    if (!isOpen || !productRef) return undefined

    let active = true
    const loadProduct = async () => {
      setLoading(true)
      try {
        const res = await fetch(`/api/products/${productRef}`)
        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data.error || 'Failed to load product')

        if (!active) return
        setDetail(data.product || null)
        const firstImage = data.product?.images?.[0] || data.product?.image || ''
        setActiveImage(firstImage)
        setSelectedSize('')
      } catch (error) {
        if (active) {
          toast.error(error.message || 'Unable to open quick view')
          onClose()
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadProduct()

    return () => {
      active = false
    }
  }, [isOpen, onClose, product?.id, product?.slug])

  useEffect(() => {
    if (!isOpen) return undefined

    const handleEscape = (event) => {
      if (event.key === 'Escape') onClose()
    }

    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [isOpen, onClose])

  const variants = useMemo(() => (Array.isArray(detail?.variants) ? detail.variants : []), [detail?.variants])
  const sizes = useMemo(() => variants.filter((variant) => Number(variant.stock || 0) > 0), [variants])
  const selectedVariant = useMemo(() => {
    if (!sizes.length) return detail?.defaultVariantId ? { id: detail.defaultVariantId, size: detail.defaultVariantSize || '', stock: detail.stockQuantity || 0, price: detail.price } : null
    return sizes.find((variant) => variant.size === selectedSize) || null
  }, [detail?.defaultVariantId, detail?.defaultVariantSize, detail?.price, detail?.stockQuantity, selectedSize, sizes])
  const imageList = detail?.images?.length ? detail.images : (detail?.image ? [detail.image] : [])
  const displayPrice = selectedVariant?.price || detail?.price || product?.price || 0

  if (!isOpen) return null

  const handleAddToCart = () => {
    if (sizes.length && !selectedVariant) {
      toast.error('Select a size first')
      return
    }

    addItem(
      {
        ...(detail || product),
        price: displayPrice,
      },
      {
        size: selectedVariant?.size || detail?.defaultVariantSize || undefined,
        variantId: selectedVariant?.id || detail?.defaultVariantId || product?.defaultVariantId,
      }
    )
    toast.success('Added to cart')
    onClose()
  }

  return (
    <div className="quick-view-overlay" onClick={onClose}>
      <div className="quick-view-modal" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-label="Quick view">
        <button type="button" className="quick-view-close" onClick={onClose} aria-label="Close quick view">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        {loading ? (
          <div className="quick-view-loading">Loading product...</div>
        ) : detail ? (
          <div className="quick-view-layout">
            <div className="quick-view-gallery">
              <div className="quick-view-main-image">
                {activeImage ? (
                  <Image
                    src={getOptimizedImageUrl(activeImage, { width: 1000, height: 1250 })}
                    alt={detail.name}
                    fill
                    sizes="(max-width: 920px) 100vw, 520px"
                    quality={72}
                  />
                ) : null}
              </div>

              {imageList.length > 1 ? (
                <div className="quick-view-thumbs">
                  {imageList.map((image) => (
                    <button type="button" key={image} className={`quick-view-thumb${activeImage === image ? ' active' : ''}`} onClick={() => setActiveImage(image)}>
                      <Image src={getOptimizedImageUrl(image, { width: 220, height: 280 })} alt="" width={72} height={92} quality={60} />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="quick-view-info">
              <p className="quick-view-brand">{detail.brand}</p>
              <h3 className="quick-view-title">{detail.name}</h3>
              <div className="quick-view-price">Rs. {Number(displayPrice || 0).toLocaleString('en-IN')}</div>
              {detail.description ? <p className="quick-view-copy">{detail.description}</p> : null}

              {sizes.length ? (
                <div className="quick-view-field">
                  <p className="quick-view-label">Size</p>
                  <div className="quick-view-sizes">
                    {sizes.map((variant) => (
                      <button type="button" key={variant.id} className={`quick-view-size${selectedVariant?.id === variant.id ? ' active' : ''}`} onClick={() => setSelectedSize(variant.size)}>
                        {variant.size}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              <button type="button" className="pdp-add quick-view-add" onClick={handleAddToCart}>
                Add to Cart
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
