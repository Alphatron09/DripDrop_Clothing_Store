import ProductCard from './ProductCard'

export default function ProductGrid({ products = [], columns = 5, emptyText = '' }) {
  const gridClass = columns === 3 ? 'product-grid product-grid-3' : 'product-grid'

  if (!products.length && emptyText) {
    return (
      <div style={{ border: '1px dashed var(--border-2)', padding: 24, textAlign: 'center', color: 'var(--text-3)', fontSize: 13 }}>
        {emptyText}
      </div>
    )
  }

  return (
    <div className={gridClass}>
      {products.map((product, i) => (
        <ProductCard key={product.id || i} product={product} />
      ))}
    </div>
  )
}
