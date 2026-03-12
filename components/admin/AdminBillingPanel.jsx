'use client'

import { AdminCard } from '@/components/admin/AdminCard'

export default function AdminBillingPanel({ billing, setBilling, savingBilling, onSaveBilling }) {
  return (
    <section className="admin-section-stack">
      <AdminCard title="Billing Settings">
        <div className="admin-form-grid">
          <div className="admin-field-stack">
            <label className="admin-field-label">Shipping</label>
            <div className="admin-pill-row">
              <button type="button" className={`admin-pill${billing.shippingEnabled ? ' active' : ''}`} onClick={() => setBilling((current) => ({ ...current, shippingEnabled: true }))}>Enabled</button>
              <button type="button" className={`admin-pill${!billing.shippingEnabled ? ' active' : ''}`} onClick={() => setBilling((current) => ({ ...current, shippingEnabled: false }))}>Disabled</button>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Default Shipping Cost</label>
            <input className="form-input" type="number" min="0" value={billing.defaultShippingCost} onChange={(event) => setBilling((current) => ({ ...current, defaultShippingCost: event.target.value }))} />
          </div>

          <div className="admin-field-stack">
            <label className="admin-field-label">Tax</label>
            <div className="admin-pill-row">
              <button type="button" className={`admin-pill${billing.taxEnabled ? ' active' : ''}`} onClick={() => setBilling((current) => ({ ...current, taxEnabled: true }))}>Enabled</button>
              <button type="button" className={`admin-pill${!billing.taxEnabled ? ' active' : ''}`} onClick={() => setBilling((current) => ({ ...current, taxEnabled: false }))}>Disabled</button>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Tax Rate (%)</label>
            <input className="form-input" type="number" min="0" max="50" value={billing.taxRate} onChange={(event) => setBilling((current) => ({ ...current, taxRate: event.target.value }))} />
          </div>
        </div>

        <div className="admin-save-bar">
          <div>
            <p className="admin-field-label">Ready to apply</p>
            <p className="admin-helper-text">Shipping and tax settings update checkout totals across the storefront.</p>
          </div>

          <button type="button" className="btn-primary" onClick={onSaveBilling} disabled={savingBilling}>
            <span>{savingBilling ? 'Saving...' : 'Save Billing Settings'}</span>
          </button>
        </div>
      </AdminCard>
    </section>
  )
}
