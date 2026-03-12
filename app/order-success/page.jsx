'use client'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useState, useEffect, Suspense } from 'react'
import toast from 'react-hot-toast'

function addBusinessDays(date, days) {
  const result = new Date(date)
  let added = 0
  while (added < days) {
    result.setDate(result.getDate() + 1)
    if (result.getDay() !== 0) added++
  }
  return result
}

function formatDate(date) {
  return date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })
}

function OrderSuccessContent() {
  const searchParams = useSearchParams()
  const orderId = searchParams.get('orderId')
  const orderNumber = searchParams.get('orderNumber')
  const [downloading, setDownloading] = useState(false)
  const [deliveryEstimate, setDeliveryEstimate] = useState(null)

  useEffect(() => {
    const loadEstimate = async () => {
      try {
        const billingRes = await fetch('/api/settings/billing')
        const data = await billingRes.json().catch(() => ({}))
        const minDays = Number(data.settings?.estimatedDeliveryMin || 3)
        const maxDays = Number(data.settings?.estimatedDeliveryMax || 7)
        const now = new Date()
        const minDate = addBusinessDays(now, minDays)
        const maxDate = addBusinessDays(now, maxDays)
        setDeliveryEstimate(`${formatDate(minDate)} - ${formatDate(maxDate)}`)
      } catch {}
    }
    loadEstimate()
  }, [])

  const downloadInvoice = async () => {
    setDownloading(true)
    try {
      const params = new URLSearchParams({ id: orderId || '', orderNumber: orderNumber || '' })
      const res = await fetch(`/api/orders?${params.toString()}`)
      const { order } = await res.json()
      const invoiceRes = await fetch('/api/invoice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order }),
      })
      if (!invoiceRes.ok) throw new Error('Failed')
      const blob = await invoiceRes.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `dripdrop-invoice-${orderNumber}.pdf`
      a.click()
      URL.revokeObjectURL(url)
      toast.success('Invoice downloaded!')
    } catch {
      toast.error('Could not generate invoice. Contact support.')
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', padding: '40px 20px' }}>
      <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'var(--gold-glow)', border: '1px solid var(--gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 32 }}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--gold)" strokeWidth="2"><polyline points="20 6 9 17 4 12" /></svg>
      </div>
      <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 36, fontWeight: 700, color: 'var(--text)', marginBottom: 12 }}>Order Confirmed</div>
      <div style={{ fontSize: 14, color: 'var(--text-3)', marginBottom: 8 }}>Thank you for your purchase</div>
      {orderNumber && <div style={{ fontSize: 13, color: 'var(--gold)', letterSpacing: '0.1em', marginBottom: 12 }}>Order #{orderNumber}</div>}
      {deliveryEstimate && (
        <div style={{ fontSize: 14, color: '#16a34a', fontWeight: 500, marginBottom: 32, padding: '10px 24px', background: 'rgba(22,163,74,0.06)', border: '1px solid rgba(22,163,74,0.15)', borderRadius: 6 }}>
          Estimated delivery: <strong>{deliveryEstimate}</strong>
        </div>
      )}
      {!deliveryEstimate && <div style={{ marginBottom: 40 }} />}
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', justifyContent: 'center' }}>
        <button className="btn-primary" onClick={downloadInvoice} disabled={downloading}>
          <span>{downloading ? 'Generating...' : 'Download Invoice'}</span>
        </button>
        <Link href="/" className="btn-ghost">Continue Shopping</Link>
      </div>
    </div>
  )
}

export default function OrderSuccessPage() {
  return <Suspense fallback={<div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading...</div>}><OrderSuccessContent /></Suspense>
}
