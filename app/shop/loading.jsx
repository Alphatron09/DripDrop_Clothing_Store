import StorefrontShell from '@/components/StorefrontShell'
import ProductGridSkeleton from '@/components/ProductGridSkeleton'

export default function ShopLoading() {
  return (
    <StorefrontShell>
      <section className="catalog-page">
        <div className="catalog-head">
          <div>
            <p className="catalog-kicker">Shop</p>
            <h1 className="catalog-title">All Products</h1>
          </div>
        </div>
        <ProductGridSkeleton count={12} />
      </section>
    </StorefrontShell>
  )
}

