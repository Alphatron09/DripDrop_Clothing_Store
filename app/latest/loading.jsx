import StorefrontShell from '@/components/StorefrontShell'
import ProductGridSkeleton from '@/components/ProductGridSkeleton'

export default function LatestLoading() {
  return (
    <StorefrontShell>
      <section className="catalog-page">
        <div className="catalog-head">
          <div>
            <p className="catalog-kicker">Latest Drops</p>
            <h1 className="catalog-title">New In</h1>
          </div>
        </div>
        <ProductGridSkeleton count={12} />
      </section>
    </StorefrontShell>
  )
}

