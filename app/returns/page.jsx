'use client'
import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import StorefrontShell from '@/components/StorefrontShell'
import toast from 'react-hot-toast'

function ReturnsContent() {
  const searchParams = useSearchParams()
  const prefilledOrder = searchParams.get('order') || ''

  const [form, setForm] = useState({
    orderNumber: prefilledOrder,
    email: '',
    reason: '',
    items: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [myReturns, setMyReturns] = useState([])
  const [isLoggedIn, setIsLoggedIn] = useState(false)

  useEffect(() => {
    const load = async () => {
      try {
        const sessionRes = await fetch('/api/auth/session')
        if (sessionRes.ok) {
          const data = await sessionRes.json()
          if (data.user) {
            setIsLoggedIn(true)
            setForm((prev) => ({ ...prev, email: data.user.email || '' }))
            const retRes = await fetch('/api/returns')
            if (retRes.ok) {
              const retData = await retRes.json()
              setMyReturns(retData.returns || [])
            }
          }
        }
      } catch {}
    }
    load()
  }, [])

  const handleSubmit = async () => {
    if (!form.orderNumber.trim()) {
      toast.error('Please enter your order number')
      return
    }
    if (!form.reason.trim()) {
      toast.error('Please provide a reason for the return')
      return
    }
    if (!isLoggedIn && !form.email.trim()) {
      toast.error('Please enter the email used for the order')
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/returns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderNumber: form.orderNumber.trim(),
          reason: form.reason.trim(),
          email: form.email.trim() || undefined,
          items: form.items.trim() || undefined,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Failed to submit return request')
      toast.success('Return request submitted successfully!')
      setSubmitted(true)
    } catch (error) {
      toast.error(error.message || 'Failed to submit return request')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <StorefrontShell>
      <div style={{ paddingTop: 40, minHeight: '70vh', maxWidth: 640, margin: '0 auto', padding: '40px 20px' }}>
        <div style={{ fontSize: 11, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: 12 }}>
          Returns
        </div>
        <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 32, fontWeight: 700, color: 'var(--text)', marginBottom: 8 }}>
          Return Request
        </h1>
        <p style={{ fontSize: 14, color: 'var(--text-3)', marginBottom: 32 }}>
          Submit a return or exchange request below. We will review and respond within 24-48 hours.
        </p>

        {submitted ? (
          <div className="admin-card" style={{ padding: 32, textAlign: 'center' }}>
            <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'var(--gold-glow)', border: '1px solid var(--gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--gold)" strokeWidth="2"><polyline points="20 6 9 17 4 12" /></svg>
            </div>
            <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8, color: 'var(--text)' }}>Request Submitted</h2>
            <p style={{ fontSize: 14, color: 'var(--text-3)' }}>
              Your return request has been submitted. We will review it and get back to you via email.
            </p>
            <button className="btn-primary" style={{ marginTop: 24 }} onClick={() => { setSubmitted(false); setForm({ orderNumber: '', email: form.email, reason: '', items: '' }) }}>
              <span>Submit Another</span>
            </button>
          </div>
        ) : (
          <div className="admin-card" style={{ padding: 24 }}>
            <div className="form-group">
              <label className="form-label">Order Number *</label>
              <input
                className="form-input"
                value={form.orderNumber}
                onChange={(e) => setForm({ ...form, orderNumber: e.target.value })}
                placeholder="e.g., DD-20250310-ABC123"
              />
            </div>

            {!isLoggedIn && (
              <div className="form-group">
                <label className="form-label">Email Address *</label>
                <input
                  className="form-input"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="Email used for the order"
                />
                <p style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 4 }}>
                  Must match the email used when placing the order.
                </p>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Items to Return (Optional)</label>
              <input
                className="form-input"
                value={form.items}
                onChange={(e) => setForm({ ...form, items: e.target.value })}
                placeholder="e.g., Black T-Shirt (Size M), Blue Jeans (Size 32)"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Reason for Return *</label>
              <textarea
                className="form-input"
                rows={4}
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
                placeholder="Please describe why you want to return the item(s)..."
                style={{ resize: 'vertical', minHeight: 100 }}
              />
            </div>

            <button className="btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={handleSubmit} disabled={submitting}>
              <span>{submitting ? 'Submitting...' : 'Submit Return Request'}</span>
            </button>
          </div>
        )}

        {isLoggedIn && myReturns.length > 0 && (
          <div style={{ marginTop: 40 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text)', marginBottom: 16 }}>Your Return Requests</h2>
            <div style={{ display: 'grid', gap: 12 }}>
              {myReturns.map((ret) => (
                <div key={ret.id} className="admin-card" style={{ padding: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <strong style={{ fontSize: 14 }}>Order #{ret.order_number || 'N/A'}</strong>
                    <span className={`return-status-badge status-${ret.status}`}>{ret.status}</span>
                  </div>
                  <p style={{ fontSize: 13, color: 'var(--text-2)', marginBottom: 4 }}>{ret.reason}</p>
                  <p style={{ fontSize: 11, color: 'var(--text-3)' }}>
                    Submitted {new Date(ret.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                  {ret.admin_notes && (
                    <p style={{ fontSize: 12, color: 'var(--text-2)', marginTop: 6, padding: '8px 12px', background: 'var(--bg-2)', borderLeft: '3px solid var(--gold)' }}>
                      {ret.admin_notes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </StorefrontShell>
  )
}

export default function ReturnsPage() {
  return (
    <Suspense fallback={<StorefrontShell><div style={{ minHeight: '70vh', display: 'grid', placeItems: 'center' }}>Loading...</div></StorefrontShell>}>
      <ReturnsContent />
    </Suspense>
  )
}
