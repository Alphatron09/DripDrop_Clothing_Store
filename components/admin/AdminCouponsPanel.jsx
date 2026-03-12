'use client'

import { useEffect, useState } from 'react'
import { AdminCard } from '@/components/admin/AdminCard'
import toast from 'react-hot-toast'

const emptyForm = { code: '', type: 'percent', value: '', minOrderAmount: '', maxUses: '', expiresAt: '' }

export default function AdminCouponsPanel() {
  const [coupons, setCoupons] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState(emptyForm)
  const [editing, setEditing] = useState(null)
  const [showForm, setShowForm] = useState(false)

  const loadCoupons = async () => {
    try {
      const res = await fetch('/api/admin/coupons')
      const data = await res.json()
      setCoupons(data.coupons || [])
    } catch {
      toast.error('Failed to load coupons')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadCoupons() }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.code || !form.value) {
      toast.error('Code and value are required')
      return
    }
    try {
      const method = editing ? 'PUT' : 'POST'
      const body = editing ? { id: editing, ...form } : form
      const res = await fetch('/api/admin/coupons', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (res.ok) {
        toast.success(editing ? 'Coupon updated' : 'Coupon created')
        setForm(emptyForm)
        setEditing(null)
        setShowForm(false)
        loadCoupons()
      } else {
        toast.error(data.error || 'Failed to save coupon')
      }
    } catch {
      toast.error('Failed to save coupon')
    }
  }

  const handleEdit = (coupon) => {
    setForm({
      code: coupon.code,
      type: coupon.type,
      value: String(coupon.value),
      minOrderAmount: String(coupon.min_order_amount || ''),
      maxUses: String(coupon.max_uses || ''),
      expiresAt: coupon.expires_at ? coupon.expires_at.split('T')[0] : '',
    })
    setEditing(coupon.id)
    setShowForm(true)
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this coupon?')) return
    try {
      const res = await fetch(`/api/admin/coupons?id=${id}`, { method: 'DELETE' })
      if (res.ok) {
        toast.success('Coupon deleted')
        loadCoupons()
      } else {
        toast.error('Failed to delete coupon')
      }
    } catch {
      toast.error('Failed to delete coupon')
    }
  }

  const handleToggle = async (coupon) => {
    try {
      const res = await fetch('/api/admin/coupons', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: coupon.id, isActive: !coupon.is_active }),
      })
      if (res.ok) {
        toast.success(coupon.is_active ? 'Coupon deactivated' : 'Coupon activated')
        loadCoupons()
      }
    } catch {
      toast.error('Failed to update coupon')
    }
  }

  if (loading) return <AdminCard title="Coupons"><p>Loading...</p></AdminCard>

  return (
    <AdminCard title="Coupons">
      <div style={{ marginBottom: 16 }}>
        <button
          type="button"
          className="catalog-btn-primary"
          onClick={() => { setShowForm(!showForm); setEditing(null); setForm(emptyForm) }}
        >
          {showForm ? 'Cancel' : 'Add Coupon'}
        </button>
      </div>

      {showForm && (
        <form className="admin-coupon-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Code</label>
            <input className="form-input" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="DRIP10" />
          </div>
          <div className="form-group">
            <label>Type</label>
            <select className="form-input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="percent">Percentage</option>
              <option value="fixed">Fixed Amount</option>
            </select>
          </div>
          <div className="form-group">
            <label>Value ({form.type === 'percent' ? '%' : 'Rs.'})</label>
            <input className="form-input" type="number" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} placeholder="10" />
          </div>
          <div className="form-group">
            <label>Min Order (Rs.)</label>
            <input className="form-input" type="number" value={form.minOrderAmount} onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })} placeholder="0" />
          </div>
          <div className="form-group">
            <label>Max Uses</label>
            <input className="form-input" type="number" value={form.maxUses} onChange={(e) => setForm({ ...form, maxUses: e.target.value })} placeholder="Unlimited" />
          </div>
          <div className="form-group">
            <label>Expires At</label>
            <input className="form-input" type="date" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} />
          </div>
          <div className="form-group span-2">
            <button type="submit" className="catalog-btn-primary">{editing ? 'Update Coupon' : 'Create Coupon'}</button>
          </div>
        </form>
      )}

      <div className="admin-coupon-grid">
        {coupons.length === 0 && <p style={{ color: 'var(--text-3)', fontSize: 13 }}>No coupons created yet. Hardcoded coupons (DRIP10, VIP20, WELCOME15) still work as fallback.</p>}
        {coupons.map((coupon) => (
          <div key={coupon.id} className="admin-coupon-row">
            <div>
              <span className="admin-coupon-code">{coupon.code}</span>
              <span style={{ fontSize: 11, color: coupon.is_active ? '#25D366' : '#999', marginLeft: 8 }}>
                {coupon.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>
            <span className="admin-coupon-detail">
              {coupon.type === 'percent' ? `${coupon.value}% off` : `Rs. ${Number(coupon.value).toLocaleString('en-IN')} off`}
            </span>
            <span className="admin-coupon-detail">
              {coupon.current_uses || 0}{coupon.max_uses ? ` / ${coupon.max_uses}` : ''} uses
            </span>
            <span className="admin-coupon-detail">
              {coupon.expires_at ? `Expires ${new Date(coupon.expires_at).toLocaleDateString()}` : 'No expiry'}
            </span>
            <div className="admin-coupon-actions">
              <button type="button" className="catalog-btn-secondary" onClick={() => handleToggle(coupon)}>
                {coupon.is_active ? 'Disable' : 'Enable'}
              </button>
              <button type="button" className="catalog-btn-secondary" onClick={() => handleEdit(coupon)}>Edit</button>
              <button type="button" className="catalog-btn-secondary" style={{ color: 'var(--gold)' }} onClick={() => handleDelete(coupon.id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </AdminCard>
  )
}
