export default function ProductGridSkeleton({ count = 8 }) {
  return (
    <div className="product-grid product-grid-skeleton">
      {Array.from({ length: count }).map((_, index) => (
        <div className="product-skeleton-card" key={`skeleton-${index}`}>
          <div className="product-skeleton-media shimmer" />
          <div className="product-skeleton-line shimmer" />
          <div className="product-skeleton-line short shimmer" />
        </div>
      ))}
    </div>
  )
}

