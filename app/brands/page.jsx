import Link from 'next/link'
import StorefrontShell from '@/components/StorefrontShell'
import { listBrands } from '@/lib/data/catalog'

export const revalidate = 60
export const metadata = {
  title: 'Brands',
  description: 'Explore top labels available on Drip Drop.',
  alternates: {
    canonical: '/brands',
  },
}

export default async function BrandsPage() {
  const brands = await listBrands()
  const featured = brands.slice(0, 3)

  return (
    <StorefrontShell>
      <section className="brands-page">
        <div className="brands-hero">
          <p className="brands-kicker">Brand Directory</p>
          <h1 className="brands-title">Built for label lovers.</h1>
          <p className="brands-copy">
            Discover refined essentials and premium labels, all curated for the Drip Drop catalog.
          </p>
          <div className="brands-feature-strip">
            {featured.map((brand) => (
              <Link
                key={brand.slug || brand.name}
                href={`/shop?brand=${encodeURIComponent(brand.slug || brand.name)}`}
                className="brands-feature-pill"
              >
                {brand.name}
              </Link>
            ))}
          </div>
        </div>

        <div className="brands-grid">
          {brands.map((brand, index) => (
            <Link
              key={brand.slug || brand.name}
              href={`/shop?brand=${encodeURIComponent(brand.slug || brand.name)}`}
              className="brands-card"
            >
              <p className="brands-card-index">{String(index + 1).padStart(2, '0')}</p>
              <h3 className="brands-card-title">{brand.name}</h3>
              <p className="brands-card-meta">
                {typeof brand.productCount === 'number' ? `${brand.productCount} styles` : 'Shop collection'}
              </p>
              <span className="brands-card-link">Explore</span>
            </Link>
          ))}
        </div>
      </section>
    </StorefrontShell>
  )
}
