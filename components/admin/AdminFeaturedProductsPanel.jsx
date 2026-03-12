'use client'

import Image from 'next/image'
import { AdminCard } from '@/components/admin/AdminCard'

const slotTitles = {
  1: 'Large Featured Slot',
  2: 'Small Featured Slot',
}

export default function AdminFeaturedProductsPanel({
  featuredProducts,
  setFeaturedProducts,
  savingFeaturedProducts,
  uploadingFeaturedSlot,
  onUploadFeaturedImage,
  onSaveFeaturedProducts,
}) {
  const heroSlots = Array.isArray(featuredProducts?.hero) ? featuredProducts.hero : []

  const updateSlot = (slot, field, value) => {
    setFeaturedProducts((current) => ({
      ...current,
      hero: current.hero.map((item) => (
        item.slot === slot ? { ...item, [field]: value } : item
      )),
    }))
  }

  return (
    <section className="admin-section-stack">
      <AdminCard title="Featured Section Editor">
        <div className="admin-feature-slot-stack">
          {heroSlots.map((slot) => (
            <div key={slot.slot} className="admin-feature-slot-card">
              <div className="admin-section-header-row">
                <div>
                  <h3>{slotTitles[slot.slot] || `Slot ${slot.slot}`}</h3>
                  <p className="admin-helper-text">Manage the homepage banner content for this slot.</p>
                </div>
              </div>

              <div className="admin-grid-two">
                <div className="admin-field-stack">
                  <label className="admin-field-label">Image Upload</label>
                  <input type="file" accept="image/*" onChange={(event) => onUploadFeaturedImage(slot.slot, event.target.files?.[0])} />
                  {uploadingFeaturedSlot === slot.slot ? <span className="admin-helper-text">Uploading image...</span> : null}
                  {slot.imageUrl ? (
                    <div className="admin-feature-preview">
                      <Image src={slot.imageUrl} alt="" width={220} height={280} />
                    </div>
                  ) : null}
                </div>

                <div className="admin-form-grid">
                  <div className="form-group">
                    <label className="form-label">Tagline</label>
                    <input className="form-input" value={slot.tagline || ''} onChange={(event) => updateSlot(slot.slot, 'tagline', event.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Main Title</label>
                    <input className="form-input" value={slot.title || ''} onChange={(event) => updateSlot(slot.slot, 'title', event.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Subtitle</label>
                    <input className="form-input" value={slot.subtitle || ''} onChange={(event) => updateSlot(slot.slot, 'subtitle', event.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Button Text</label>
                    <input className="form-input" value={slot.buttonText || ''} onChange={(event) => updateSlot(slot.slot, 'buttonText', event.target.value)} />
                  </div>
                  <div className="form-group admin-grid-span-2">
                    <label className="form-label">Button Link</label>
                    <input className="form-input" value={slot.buttonLink || ''} onChange={(event) => updateSlot(slot.slot, 'buttonLink', event.target.value)} placeholder="/shop, /shop?category=men, /product/slug, or https://..." />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="admin-save-bar">
          <div>
            <p className="admin-field-label">Homepage banners</p>
            <p className="admin-helper-text">Each slot supports a custom image, copy, CTA text, and custom URL.</p>
          </div>

          <button type="button" className="btn-primary" onClick={onSaveFeaturedProducts} disabled={savingFeaturedProducts}>
            <span>{savingFeaturedProducts ? 'Saving...' : 'Save Featured Section'}</span>
          </button>
        </div>
      </AdminCard>
    </section>
  )
}
