'use client'

import { useEffect, useMemo, useState } from 'react'
import StorefrontShell from '@/components/StorefrontShell'

const ongoingStatuses = new Set(['pending', 'processing', 'shipped'])

export default function OrdersPage() {
  const [session, setSession] = useState(null)
  const [sessionLoading, setSessionLoading] = useState(true)
  const [orderNumber, setOrderNumber] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(false)
  const [orders, setOrders] = useState([])
  const [error, setError] = useState('')

  const loadAccountOrders = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/orders')
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Unable to fetch orders')
      setOrders(data.orders || [])
    } catch (err) {
      setOrders([])
      setError(err?.message || 'Unable to fetch orders')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const loadSession = async () => {
      try {
        const res = await fetch('/api/auth/session')
        if (!res.ok) {
          setSession(null)
          return
        }
        const data = await res.json()
        setSession(data.user || null)
      } catch {
        setSession(null)
      } finally {
        setSessionLoading(false)
      }
    }
    loadSession()
  }, [])

  useEffect(() => {
    if (session) {
      loadAccountOrders()
    }
  }, [session])

  const lookupOrders = async () => {
    setError('')
    if (!orderNumber.trim()) {
      setError('Enter your order number to continue.')
      return
    }
    if (!email.trim() && !phone.trim()) {
      setError('Enter the email or phone used at checkout.')
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/orders/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderNumber: orderNumber.trim(),
          email: email.trim() || undefined,
          phone: phone.trim() || undefined,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Unable to fetch orders')
      setOrders(data.orders || [])
    } catch (err) {
      setOrders([])
      setError(err?.message || 'Unable to fetch orders')
    } finally {
      setLoading(false)
    }
  }

  const { ongoing, past } = useMemo(() => {
    const ongoingList = []
    const pastList = []
    for (const order of orders) {
      if (ongoingStatuses.has(order.status)) ongoingList.push(order)
      else pastList.push(order)
    }
    return { ongoing: ongoingList, past: pastList }
  }, [orders])

  const formatMoney = (value) => `Rs. ${Math.round(Number(value || 0) / 100).toLocaleString('en-IN')}`

  return (
    <StorefrontShell>
      <section style={{ padding: '40px 0 80px' }}>
        <div className="catalog-head">
          <div>
            <p className="catalog-kicker">Customer Orders</p>
            <h1 className="catalog-title">Track Your Orders</h1>
            <p className="catalog-subtitle">
              {session
                ? `Signed in as ${session.email}. Your order history is loaded automatically.`
                : 'Use your order number with the checkout email or phone to view a guest order.'}
            </p>
          </div>
        </div>

        {!session && !sessionLoading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, maxWidth: 980, marginBottom: 20 }}>
            <input
              className="form-input"
              placeholder="Order Number"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
            />
            <input
              className="form-input"
              placeholder="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <input
              className="form-input"
              placeholder="Phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <button className="btn-primary" onClick={lookupOrders} disabled={loading}>
              <span>{loading ? 'Loading...' : 'Find Order'}</span>
            </button>
          </div>
        ) : null}

        {error ? <div style={{ color: '#ef4444', fontSize: 13, marginBottom: 24 }}>{error}</div> : null}

        <div style={{ marginTop: 28 }}>
          <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: 26, marginBottom: 14 }}>Ongoing Orders</h2>
          {ongoing.length === 0 ? (
            <div style={{ border: '1px dashed var(--border-2)', padding: 20, color: 'var(--text-3)' }}>No ongoing orders yet.</div>
          ) : (
            <div style={{ display: 'grid', gap: 14 }}>
              {ongoing.map((order) => (
                <OrderCard key={order.id} order={order} formatMoney={formatMoney} />
              ))}
            </div>
          )}
        </div>

        <div style={{ marginTop: 34 }}>
          <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: 26, marginBottom: 14 }}>Previous Orders</h2>
          {past.length === 0 ? (
            <div style={{ border: '1px dashed var(--border-2)', padding: 20, color: 'var(--text-3)' }}>No previous orders yet.</div>
          ) : (
            <div style={{ display: 'grid', gap: 14 }}>
              {past.map((order) => (
                <OrderCard key={order.id} order={order} formatMoney={formatMoney} />
              ))}
            </div>
          )}
        </div>
      </section>
    </StorefrontShell>
  )
}

function OrderCard({ order, formatMoney }) {
  return (
    <div style={{ border: '1px solid var(--border)', background: 'var(--card)', padding: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 10 }}>
        <div style={{ fontSize: 12, color: 'var(--gold)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>{order.order_number}</div>
        <div style={{ fontSize: 12, color: 'var(--text-3)', textTransform: 'capitalize' }}>Status: {order.status}</div>
      </div>
      <div style={{ fontSize: 13, color: 'var(--text-2)', marginBottom: 8 }}>Total: {formatMoney(order.total)}</div>
      <div style={{ fontSize: 12, color: 'var(--text-3)' }}>
        {new Date(order.created_at).toLocaleDateString('en-IN')}
      </div>
    </div>
  )
}
