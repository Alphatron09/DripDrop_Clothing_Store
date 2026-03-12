'use client'
import { useMemo, useState } from 'react'
import Header from '@/components/Header'
import AnnouncementBar from '@/components/AnnouncementBar'
import Hero from '@/components/Hero'
import ProductGrid from '@/components/ProductGrid'
import SearchModal from '@/components/SearchModal'
import Footer from '@/components/Footer'
import RecentlyViewed from '@/components/RecentlyViewed'
import Link from 'next/link'
import Image from 'next/image'

const fallbackCategories = [
  { name: 'Shirts', slug: 'shirts', image: '' },
  { name: 'Trousers', slug: 'trousers', image: '' },
  { name: 'Jeans', slug: 'jeans', image: '' },
  { name: 'T-Shirts', slug: 'tshirts', image: '' },
  { name: 'Jackets', slug: 'jackets', image: '' },
  { name: 'Shorts', slug: 'shorts', image: '' },
]

const fallbackBrands = [
  'Snitch Select',
  'Urban Theory',
  'Edge Works',
  'District Wear',
  'No Label',
  'Monochrome Studio',
  'Daily Fit Co.',
  'Core Knit',
]

const uniqueValues = (items = [], limit = 10) => {
  const normalized = items
    .map(value => typeof value === 'string' ? value.trim() : '')
    .filter(Boolean)
  return Array.from(new Set(normalized)).slice(0, limit)
}

export default function HomeClient({
  heroSlots = [],
  newArrivals = [],
  trending = [],
  autoGridProducts = [],
  looksToCopyProducts = [],
  categories = [],
  brands = [],
  tickerItems = [],
}) {
  const [searchOpen, setSearchOpen] = useState(false)
  const [activeTab, setActiveTab] = useState('ALL')

  const displayCategories = (categories.length ? categories : fallbackCategories).slice(0, 6)

  const tickerNames = useMemo(
    () => tickerItems.map(item => item?.title || item?.name || '').filter(Boolean),
    [tickerItems]
  )

  const brandNames = useMemo(
    () => brands.map(brand => brand?.name || '').filter(Boolean),
    [brands]
  )

  const stripItems = useMemo(() => {
    const source = tickerNames.length ? tickerNames : (brandNames.length ? brandNames : fallbackBrands)
    return uniqueValues(source, 10)
  }, [tickerNames, brandNames])

  const brandTags = useMemo(() => {
    const combined = [...brandNames, ...tickerNames, ...fallbackBrands]
    return uniqueValues(combined, 12)
  }, [brandNames, tickerNames])

  const allProducts = useMemo(() => {
    const map = new Map()
    ;[...autoGridProducts, ...newArrivals, ...trending].forEach(p => {
      if (p?.id && !map.has(p.id)) map.set(p.id, p)
    })
    return Array.from(map.values())
  }, [autoGridProducts, newArrivals, trending])

  const filterTabs = useMemo(() => {
    const cats = new Set()
    allProducts.forEach(p => {
      if (p.category) cats.add(p.category.charAt(0).toUpperCase() + p.category.slice(1))
    })
    return ['ALL', ...Array.from(cats).slice(0, 7)]
  }, [allProducts])

  const filteredProducts = useMemo(() => {
    if (activeTab === 'ALL') return allProducts.slice(0, 10)
    return allProducts.filter(p => p.category?.toLowerCase() === activeTab.toLowerCase()).slice(0, 10)
  }, [activeTab, allProducts])

  return (
    <>
      <AnnouncementBar />
      <Header onSearchOpen={() => setSearchOpen(true)} />
      <SearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />

      <main className="page-content snitch-home">
        <Hero heroSlots={heroSlots} />

        <section className="snitch-home-strip" aria-label="Trending labels">
          <div className="snitch-home-strip-track">
            {[...stripItems, ...stripItems, ...stripItems, ...stripItems].map((item, index) => (
              <span key={`${item}-${index}`} className="snitch-home-strip-item">{item}</span>
            ))}
          </div>
        </section>

        <section className="snitch-home-section snitch-category-section">
          <div className="snitch-home-head">
            <div>
              <p className="snitch-home-kicker">Shop by Category</p>
              <h2 className="snitch-home-title">Explore collections</h2>
            </div>
            <Link href="/shop" className="snitch-head-link">View all</Link>
          </div>

          <div className="snitch-category-grid">
            {displayCategories.map((cat) => (
              <Link key={cat.slug} href={`/shop?category=${cat.slug}`} className="snitch-category-card">
                {cat.image && (
                  <Image
                    src={cat.image}
                    alt={cat.name}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16.6vw"
                    quality={65}
                    className="snitch-category-img"
                  />
                )}
                <span className="snitch-category-name">{cat.name}</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="snitch-home-banner">
          <div className="snitch-home-banner-copy">
            <p className="snitch-home-banner-kicker">Limited Offer</p>
            <h3 className="snitch-home-banner-title">Get 10% OFF + Free Shipping</h3>
            <p className="snitch-home-banner-meta">Code: FIRST10</p>
          </div>
          <Link href="/shop?tag=sale" className="snitch-btn snitch-btn-light">Shop Offer</Link>
        </section>

        <section className="snitch-home-section snitch-products-section">
          <div className="snitch-home-head">
            <div>
              <p className="snitch-home-kicker">New & Popular</p>
              <h2 className="snitch-home-title">Curated for you</h2>
            </div>
            <Link href="/shop" className="snitch-head-link">View all</Link>
          </div>
          <div className="catalog-tabs">
            {filterTabs.map(tab => (
              <button
                key={tab}
                type="button"
                className={`catalog-tab${activeTab === tab ? ' active' : ''}`}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
          <ProductGrid products={filteredProducts} columns={5} emptyText="No products yet." />
        </section>

        <section className="snitch-home-section snitch-products-section">
          <div className="snitch-home-head">
            <div>
              <p className="snitch-home-kicker">Trending Now</p>
              <h2 className="snitch-home-title">Popular picks</h2>
            </div>
            <Link href="/shop?tag=trending" className="snitch-head-link">View all</Link>
          </div>
          <ProductGrid products={trending} columns={5} emptyText="No products yet." />
        </section>

        <RecentlyViewed />
      </main>

      <Footer />
    </>
  )
}
