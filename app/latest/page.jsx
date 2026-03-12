import Link from 'next/link'
import StorefrontShell from '@/components/StorefrontShell'
import ProductGrid from '@/components/ProductGrid'
import { listProducts } from '@/lib/data/catalog'

export const revalidate = 60
export const metadata = {
  title: 'Latest Drops',
  description: 'Explore the newest arrivals from DRIP DROP.',
  alternates: {
    canonical: '/latest',
  },
}

const readParam = (value) => {
  if (Array.isArray(value)) return value[0] || ''
  return value || ''
}

const buildQuery = (params) => {
  const qp = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (!value || value === 'all') return
    qp.set(key, String(value))
  })
  qp.set('latest', '1')
  return `/latest?${qp.toString()}`
}

const tabs = [
  { label: 'All Latest', value: 'all' },
  { label: 'Men', value: 'men' },
  { label: 'Women', value: 'women' },
  { label: 'Luxury', value: 'luxury' },
  { label: 'Sale', value: 'sale' },
]

export default async function LatestPage({ searchParams }) {
  const category = readParam(searchParams?.category)
  const sort = readParam(searchParams?.sort) || 'newest'

  const data = await listProducts({
    latestOnly: true,
    category: category || undefined,
    sort,
    limit: 24,
    page: 1,
  })

  return (
    <StorefrontShell>
      <section className="catalog-page">
        <div className="catalog-head">
          <div>
            <p className="catalog-kicker">Latest Drops</p>
            <h1 className="catalog-title">New In</h1>
            <p className="catalog-subtitle">Fresh additions curated for this week.</p>
          </div>
          <form method="GET" className="catalog-head-sort">
            <input type="hidden" name="latest" value="1" />
            {category ? <input type="hidden" name="category" value={category} /> : null}
            <select name="sort" defaultValue={sort}>
              <option value="newest">Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="name_asc">Name: A-Z</option>
              <option value="name_desc">Name: Z-A</option>
            </select>
            <button className="catalog-btn-primary" type="submit">Sort</button>
          </form>
        </div>

        <div className="catalog-tabs">
          {tabs.map((tab) => (
            <Link
              key={tab.value}
              href={buildQuery({ category: tab.value === 'all' ? '' : tab.value, sort })}
              className={`catalog-tab${(category || 'all') === tab.value ? ' active' : ''}`}
            >
              {tab.label}
            </Link>
          ))}
        </div>

        <ProductGrid products={data.products || []} columns={4} emptyText="No latest products yet." />
      </section>
    </StorefrontShell>
  )
}
