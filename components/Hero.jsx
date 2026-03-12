'use client'
import Link from 'next/link'
import Image from 'next/image'
import { useMemo } from 'react'
import { getOptimizedImageUrl } from '@/lib/utils/images'

const defaultPanels = [
  { label: 'Shirts', href: '/shop?category=shirts', image: '' },
  { label: 'Trousers', href: '/shop?category=trousers', image: '' },
  { label: 'T-Shirts', href: '/shop?category=tshirts', image: '' },
]

export default function Hero({ heroSlots = [] }) {
  const panels = useMemo(() => {
    const slots = (Array.isArray(heroSlots) ? heroSlots : [])
      .filter((slot) => slot && (slot.imageUrl || slot.title || slot.product?.id))
      .sort((a, b) => Number(a.slot || 0) - Number(b.slot || 0))
      .slice(0, 3)

    return defaultPanels.map((def, i) => {
      const slot = slots[i]
      if (!slot) return def
      return {
        label: slot.title || slot.product?.name || def.label,
        href: slot.buttonLink || (slot.product ? `/product/${slot.product.slug || slot.product.id}` : def.href),
        image: slot.imageUrl || slot.product?.image || def.image,
      }
    })
  }, [heroSlots])

  return (
    <section className="snitch-hero">
      <Link href={panels[0].href} className="snitch-hero-panel snitch-hero-panel-main">
        {panels[0].image ? (
          <Image
            src={getOptimizedImageUrl(panels[0].image, { width: 1280, height: 1600 })}
            alt={panels[0].label}
            fill
            sizes="(max-width: 1024px) 100vw, 60vw"
            priority
            quality={72}
            className="snitch-hero-panel-img"
          />
        ) : (
          <div className="snitch-hero-fallback">{panels[0].label}</div>
        )}
        <span className="snitch-hero-panel-label">{panels[0].label}</span>
      </Link>

      <div className="snitch-hero-side">
        {panels.slice(1).map((panel, i) => (
          <Link key={i} href={panel.href} className="snitch-hero-panel snitch-hero-panel-side">
            {panel.image ? (
              <Image
                src={getOptimizedImageUrl(panel.image, { width: 720, height: 900 })}
                alt={panel.label}
                fill
                sizes="(max-width: 1024px) 50vw, 30vw"
                priority={i === 0}
                quality={68}
                className="snitch-hero-panel-img"
              />
            ) : (
              <div className="snitch-hero-fallback">{panel.label}</div>
            )}
            <span className="snitch-hero-panel-label">{panel.label}</span>
          </Link>
        ))}
      </div>
    </section>
  )
}
