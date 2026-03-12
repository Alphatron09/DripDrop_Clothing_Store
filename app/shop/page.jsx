import Link from 'next/link'
import StorefrontShell from '@/components/StorefrontShell'
import ProductGrid from '@/components/ProductGrid'
import Breadcrumb from '@/components/Breadcrumb'
import { listBrands, listCategories, listProducts, listAvailableSizes } from '@/lib/data/catalog'

export const revalidate = 60
export const metadata = {
  title: 'Shop',
  description: 'Browse premium clothing with size and price filters.',
  alternates: {
    canonical: '/shop',
  },
}

const readParam = (value) => {
  if (Array.isArray(value)) return value[0] || ''
  return value || ''
}

const toNumberOrNull = (value) => {
  const n = Number(value)
  return Number.isFinite(n) && n >= 0 ? n : null
}

const buildQuery = (params) => {
  const qp = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '' || value === 'all') return
    qp.set(key, String(value))
  })
  const q = qp.toString()
  return q ? `/shop?${q}` : '/shop'
}

export default async function ShopPage({ searchParams }) {
  const category = readParam(searchParams?.category)
  const brand = readParam(searchParams?.brand)
  const tag = readParam(searchParams?.tag)
  const size = readParam(searchParams?.size)
  const sort = readParam(searchParams?.sort) || 'newest'
  const minPriceRaw = readParam(searchParams?.minPrice)
  const maxPriceRaw = readParam(searchParams?.maxPrice)
  const page = Math.max(1, Number(readParam(searchParams?.page) || 1))

  const minPrice = toNumberOrNull(minPriceRaw)
  const maxPrice = toNumberOrNull(maxPriceRaw)

  const [categories, brands, data, availableSizes] = await Promise.all([
    listCategories(),
    listBrands(),
    listProducts({
      category: category || undefined,
      brand: brand || undefined,
      tag: tag || undefined,
      size: size || undefined,
      minPrice,
      maxPrice,
      sort,
      page,
      limit: 24,
    }),
    listAvailableSizes(),
  ])

  const hasProducts = (data?.products || []).length > 0
  const totalPages = Math.max(1, Number(data?.pages || 1))

  const baseParams = {
    category,
    brand,
    tag,
    size,
    sort,
    minPrice: minPriceRaw,
    maxPrice: maxPriceRaw,
  }

  const collectionMeta = (() => {
    if (tag === 'sale') {
      return {
        kicker: 'Sale Section',
        title: 'Deals & markdowns',
        subtitle: 'Limited-time discounts across selected styles.',
      }
    }
    if (tag === 'trending') {
      return {
        kicker: 'Popular Now',
        title: 'Trending collection',
        subtitle: 'Best-performing picks this week.',
      }
    }
    if (tag === 'new' || tag === 'latest') {
      return {
        kicker: 'Fresh Drop',
        title: 'New arrivals',
        subtitle: 'Latest additions curated for this week.',
      }
    }
    if (brand) {
      return {
        kicker: 'Brand Store',
        title: decodeURIComponent(brand),
        subtitle: 'Browse this label across all categories.',
      }
    }
    return {
      kicker: 'Shop',
      title: 'All products',
      subtitle: 'Premium essentials across men, women, luxury, and sale collections.',
    }
  })()

  const shopBreadcrumbs = [
    { label: 'Home', href: '/' },
    { label: 'Shop' },
  ]

  return (
    <StorefrontShell>
      <Breadcrumb items={shopBreadcrumbs} />
      <section className="catalog-page">
        <div className="catalog-head">
          <div>
            <p className="catalog-kicker">{collectionMeta.kicker}</p>
            <h1 className="catalog-title">{collectionMeta.title}</h1>
            <p className="catalog-subtitle">{collectionMeta.subtitle}</p>
          </div>
        </div>

        <div className="catalog-tabs">
          <Link href={buildQuery({ ...baseParams, tag: '', page: 1 })} className={`catalog-tab${!tag ? ' active' : ''}`}>All</Link>
          <Link href={buildQuery({ ...baseParams, tag: 'new', page: 1 })} className={`catalog-tab${tag === 'new' ? ' active' : ''}`}>New</Link>
          <Link href={buildQuery({ ...baseParams, tag: 'trending', page: 1 })} className={`catalog-tab${tag === 'trending' ? ' active' : ''}`}>Trending</Link>
          <Link href={buildQuery({ ...baseParams, tag: 'sale', page: 1 })} className={`catalog-tab${tag === 'sale' ? ' active' : ''}`}>Sale</Link>
        </div>

        <form className="catalog-filters" method="GET">
          {tag ? <input type="hidden" name="tag" value={tag} /> : null}
          <label>
            <span>Category</span>
            <select name="category" defaultValue={category || 'all'}>
              <option value="all">All</option>
              {categories.map((item) => (
                <option key={item.slug} value={item.slug}>{item.name}</option>
              ))}
            </select>
          </label>

          <label>
            <span>Brand</span>
            <select name="brand" defaultValue={brand || 'all'}>
              <option value="all">All</option>
              {brands.map((item) => (
                <option key={item.slug || item.name} value={item.slug || item.name}>{item.name}</option>
              ))}
            </select>
          </label>

          <label>
            <span>Size</span>
            <select name="size" defaultValue={size || 'all'}>
              <option value="all">All</option>
              {availableSizes.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>

          <label>
            <span>Min Price</span>
            <input name="minPrice" type="number" min="0" placeholder="0" defaultValue={minPriceRaw} />
          </label>

          <label>
            <span>Max Price</span>
            <input name="maxPrice" type="number" min="0" placeholder="100000" defaultValue={maxPriceRaw} />
          </label>

          <label>
            <span>Sort</span>
            <select name="sort" defaultValue={sort}>
              <option value="newest">Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="name_asc">Name: A-Z</option>
              <option value="name_desc">Name: Z-A</option>
            </select>
          </label>

          <div className="catalog-filter-actions">
            <button type="submit" className="catalog-btn-primary">Apply</button>
            <Link href="/shop" className="catalog-btn-secondary">Reset</Link>
          </div>
        </form>

        {hasProducts ? (
          <ProductGrid products={data.products} columns={4} />
        ) : (
          <div className="empty-state">
            <h3>No products found</h3>
            <p>Try adjusting size, brand, or price filters.</p>
          </div>
        )}

        <div className="catalog-pagination">
          <Link
            href={buildQuery({ ...baseParams, page: Math.max(1, page - 1) })}
            className={`catalog-page-link${page <= 1 ? ' disabled' : ''}`}
            aria-disabled={page <= 1}
          >
            Previous
          </Link>
          <span>Page {page} of {totalPages}</span>
          <Link
            href={buildQuery({ ...baseParams, page: Math.min(totalPages, page + 1) })}
            className={`catalog-page-link${page >= totalPages ? ' disabled' : ''}`}
            aria-disabled={page >= totalPages}
          >
            Next
          </Link>
        </div>
      </section>
    </StorefrontShell>
  )
}
