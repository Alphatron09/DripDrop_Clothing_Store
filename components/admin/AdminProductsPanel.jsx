'use client'

import Image from 'next/image'
import { AdminCard } from '@/components/admin/AdminCard'
import { STOREFRONT_CATEGORIES } from '@/lib/constants/storefront'

const badgeOptions = ['new', 'trending', 'bestseller', 'limited']
const money = (value) => `Rs. ${Number(value || 0).toLocaleString('en-IN')}`
const shortId = (value) => String(value || '').slice(0, 8).toUpperCase()

const createEmptyVariant = () => ({
  size: '',
  color: '',
  price: '',
  stock: 0,
})

const emptyProduct = {
  id: null,
  name: '',
  slug: '',
  price: '',
  originalPrice: '',
  brandName: '',
  category: 'men',
  badge: '',
  description: '',
  fabricCare: '',
  freeShipping: false,
  stockQuantity: '',
  images: [],
  variants: [],
}

export default function AdminProductsPanel({
  productForm,
  setProductForm,
  productSearch,
  setProductSearch,
  filteredProducts,
  effectiveStock,
  uploading,
  productSaving,
  onUploadImages,
  onSaveProduct,
  onEditProduct,
  onDeleteProduct,
}) {
  const updateVariant = (index, field, value) => {
    setProductForm((current) => ({
      ...current,
      variants: current.variants.map((variant, variantIndex) => (
        variantIndex === index ? { ...variant, [field]: value } : variant
      )),
    }))
  }

  return (
    <section className="admin-section-stack">
      <AdminCard title={productForm.id ? 'Edit Product' : 'Create Product'}>
        <div className="admin-form-grid">
          <div className="form-group">
            <label className="form-label">Name</label>
            <input className="form-input" value={productForm.name} onChange={(event) => setProductForm((current) => ({ ...current, name: event.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Slug</label>
            <input className="form-input" value={productForm.slug} onChange={(event) => setProductForm((current) => ({ ...current, slug: event.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Price</label>
            <input className="form-input" type="number" min="0" value={productForm.price} onChange={(event) => setProductForm((current) => ({ ...current, price: event.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Original Price</label>
            <input className="form-input" type="number" min="0" value={productForm.originalPrice} onChange={(event) => setProductForm((current) => ({ ...current, originalPrice: event.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Brand Name</label>
            <input className="form-input" value={productForm.brandName} onChange={(event) => setProductForm((current) => ({ ...current, brandName: event.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Category</label>
            <select className="form-input" value={productForm.category || 'men'} onChange={(event) => setProductForm((current) => ({ ...current, category: event.target.value }))}>
              {STOREFRONT_CATEGORIES.map((category) => (
                <option key={category.slug} value={category.slug}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Stock Quantity</label>
            <input className="form-input" type="number" min="0" value={productForm.stockQuantity} onChange={(event) => setProductForm((current) => ({ ...current, stockQuantity: event.target.value }))} />
            <span className="admin-helper-text">
              {(productForm.variants || []).length > 0
                ? `Synced from variants: ${effectiveStock} units`
                : 'Used directly when no size-specific variants are added.'}
            </span>
          </div>
        </div>

        <div className="admin-field-stack">
          <label className="admin-field-label">Badge</label>
          <div className="admin-pill-row">
            {badgeOptions.map((badge) => (
              <button
                key={badge}
                type="button"
                className={`admin-pill${productForm.badge === badge ? ' active' : ''}`}
                onClick={() => setProductForm((current) => ({ ...current, badge: current.badge === badge ? '' : badge }))}
              >
                {badge}
              </button>
            ))}
          </div>
        </div>

        <div className="admin-field-stack">
          <label className="admin-field-label">Free Shipping</label>
          <div className="admin-pill-row">
            <button type="button" className={`admin-pill${productForm.freeShipping ? ' active' : ''}`} onClick={() => setProductForm((current) => ({ ...current, freeShipping: true }))}>Enabled</button>
            <button type="button" className={`admin-pill${!productForm.freeShipping ? ' active' : ''}`} onClick={() => setProductForm((current) => ({ ...current, freeShipping: false }))}>Disabled</button>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Description</label>
          <textarea className="form-input" rows="4" value={productForm.description} onChange={(event) => setProductForm((current) => ({ ...current, description: event.target.value }))} />
        </div>

        <div className="form-group">
          <label className="form-label">Fabric Care</label>
          <textarea className="form-input" rows="3" value={productForm.fabricCare} onChange={(event) => setProductForm((current) => ({ ...current, fabricCare: event.target.value }))} />
        </div>

        <div className="admin-field-stack">
          <div className="admin-section-header-row">
            <div>
              <p className="admin-field-label">Size inventory</p>
              <p className="admin-helper-text">Optional. Leave empty to sell this product as one-size.</p>
            </div>
            <button type="button" className="btn-ghost" onClick={() => setProductForm((current) => ({ ...current, variants: [...current.variants, createEmptyVariant()] }))}>
              Add size row
            </button>
          </div>

          {(productForm.variants || []).length ? (
            <div className="admin-variant-stack">
              {productForm.variants.map((variant, index) => (
                <div key={`${variant.id || 'new'}-${index}`} className="admin-variant-row">
                  <input className="form-input" placeholder="Size" value={variant.size || ''} onChange={(event) => updateVariant(index, 'size', event.target.value)} />
                  <input className="form-input" placeholder="Color" value={variant.color || ''} onChange={(event) => updateVariant(index, 'color', event.target.value)} />
                  <input className="form-input" type="number" min="0" placeholder="Price" value={variant.price ?? ''} onChange={(event) => updateVariant(index, 'price', event.target.value)} />
                  <input className="form-input" type="number" min="0" placeholder="Stock" value={variant.stock ?? 0} onChange={(event) => updateVariant(index, 'stock', event.target.value)} />
                  <button type="button" className="admin-icon-button" onClick={() => setProductForm((current) => ({ ...current, variants: current.variants.filter((_, variantIndex) => variantIndex !== index) }))}>
                    Remove
                  </button>
                </div>
              ))}
            </div>
          ) : null}
        </div>

        <div className="admin-field-stack">
          <label className="form-label">Photos</label>
          <input type="file" multiple onChange={(event) => onUploadImages(event.target.files)} />
          {uploading ? <span className="admin-helper-text">Uploading images...</span> : null}
          {productForm.images.length ? (
            <div className="admin-image-grid">
              {productForm.images.map((image, index) => (
                <div key={`${image}-${index}`} className="admin-image-cell">
                  <Image src={image} alt="" width={120} height={150} />
                  <button
                    type="button"
                    className="admin-image-remove"
                    onClick={() => setProductForm((current) => ({ ...current, images: current.images.filter((_, imageIndex) => imageIndex !== index) }))}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          ) : null}
        </div>

        <div className="admin-action-row">
          <button type="button" className="btn-primary" onClick={onSaveProduct} disabled={productSaving}>
            <span>{productSaving ? 'Saving...' : 'Save Product'}</span>
          </button>
          {productForm.id ? (
            <button type="button" className="btn-ghost" onClick={() => setProductForm(emptyProduct)}>
              Cancel edit
            </button>
          ) : null}
        </div>
      </AdminCard>

      <AdminCard title="Products">
        <div className="admin-list-toolbar">
          <input
            className="form-input"
            placeholder="Search by product name, brand, badge, or id"
            value={productSearch}
            onChange={(event) => setProductSearch(event.target.value)}
          />
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table-v2">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Brand</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Shipping</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((product) => (
                <tr key={product.id}>
                  <td>{shortId(product.id)}</td>
                  <td>{product.name}</td>
                  <td>{product.brandName || '-'}</td>
                  <td>{product.categoryName || product.category || '-'}</td>
                  <td>{money(product.price)}</td>
                  <td>{product.stockQuantity}</td>
                  <td>{product.freeShipping ? 'Free' : 'Default rate'}</td>
                  <td className="admin-actions-cell">
                    <button type="button" className="admin-inline-link" onClick={() => onEditProduct(product.id)}>Edit</button>
                    <button type="button" className="admin-inline-link danger" onClick={() => onDeleteProduct(product.id)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AdminCard>
    </section>
  )
}
