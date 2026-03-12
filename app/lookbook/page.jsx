import StorefrontShell from '@/components/StorefrontShell'
import ProductGrid from '@/components/ProductGrid'
import { listProducts } from '@/lib/data/catalog'

export const revalidate = 120

export const metadata = {
  title: 'Looks To Copy',
  description: 'Seasonal product edits pulled directly from the live catalog.',
  alternates: {
    canonical: '/lookbook',
  },
}

export default async function LookbookPage() {
  const data = await listProducts({ sort: 'newest', limit: 12, page: 1 })

  return (
    <StorefrontShell>
      <section className="catalog-page">
        <div className="catalog-head">
          <div>
            <p className="catalog-kicker">Style Edit</p>
            <h1 className="catalog-title">Looks to copy this season</h1>
            <p className="catalog-subtitle">A live product edit built directly from the latest catalog drops.</p>
          </div>
        </div>

        <ProductGrid products={data.products || []} columns={4} emptyText="No products available yet." />
      </section>
    </StorefrontShell>
  )
}
