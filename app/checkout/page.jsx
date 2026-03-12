'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import Script from 'next/script'
import { useCartStore } from '@/stores/useCartStore'
import Logo from '@/components/Logo'
import toast from 'react-hot-toast'

const defaultBilling = {
  taxEnabled: true,
  taxRate: 18,
  shippingEnabled: true,
  defaultShippingCost: 0,
  codEnabled: true,
  codPrepayPerItem: 100,
  estimatedDeliveryMin: 3,
  estimatedDeliveryMax: 7,
}

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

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

export default function CheckoutPage() {
  const router = useRouter()
  const { items, getSubtotal, getDiscountAmount, coupon, clearCart } = useCartStore()
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    pincode: '',
    country: 'India',
  })
  const [loading, setLoading] = useState(false)
  const [billing, setBilling] = useState(defaultBilling)
  const [paymentReady, setPaymentReady] = useState(false)
  const [paymentMode, setPaymentMode] = useState('razorpay')

  // Saved addresses
  const [savedAddresses, setSavedAddresses] = useState([])
  const [selectedAddressId, setSelectedAddressId] = useState('new')
  const [isLoggedIn, setIsLoggedIn] = useState(false)

  // Pincode validation
  const [pincodeValid, setPincodeValid] = useState(null)
  const [pincodeChecking, setPincodeChecking] = useState(false)
  const [pincodeMessage, setPincodeMessage] = useState('')

  // Delivery estimate
  const [deliveryEstimate, setDeliveryEstimate] = useState(null)

  useEffect(() => {
    const loadPageData = async () => {
      try {
        const [billingRes, sessionRes] = await Promise.all([
          fetch('/api/settings/billing'),
          fetch('/api/auth/session').catch(() => null),
        ])
        const billingData = await billingRes.json().catch(() => ({}))
        if (billingRes.ok && billingData.settings) {
          const merged = { ...defaultBilling, ...billingData.settings }
          setBilling(merged)
          if (merged.codEnabled === false) setPaymentMode('razorpay')
        }

        if (sessionRes?.ok) {
          const sessionData = await sessionRes.json().catch(() => ({}))
          const user = sessionData.user
          if (user) {
            setIsLoggedIn(true)
            setForm((current) => ({
              ...current,
              firstName: current.firstName || user.firstName || '',
              lastName: current.lastName || user.lastName || '',
              email: current.email || user.email || '',
              phone: current.phone || String(user.phone || '').replace(/\D/g, '').slice(-10),
            }))
            // Load saved addresses
            try {
              const addrRes = await fetch('/api/addresses')
              if (addrRes.ok) {
                const addrData = await addrRes.json()
                setSavedAddresses(addrData.addresses || [])
              }
            } catch {}
          }
        }
      } catch {
        setBilling(defaultBilling)
      }
    }
    loadPageData()
  }, [])

  const subtotal = getSubtotal()
  const discountAmount = getDiscountAmount()
  const taxableAmount = Math.max(0, subtotal - discountAmount)
  const gst = billing.taxEnabled ? Math.round(taxableAmount * (Number(billing.taxRate || 0) / 100)) : 0
  const shippingCost = billing.shippingEnabled ? Number(billing.defaultShippingCost || 0) : 0
  const total = Math.round(taxableAmount + gst + shippingCost)
  const fmt = n => `Rs. ${Math.round(Number(n || 0)).toLocaleString('en-IN')}`

  const isCod = paymentMode === 'cod'
  const codPrepayPerItem = Number(billing.codPrepayPerItem || 100)
  const totalItemCount = items.reduce((sum, item) => sum + item.quantity, 0)
  const codPrepayTotal = Math.min(codPrepayPerItem * totalItemCount, total)

  const update = field => (e) => setForm({ ...form, [field]: e.target.value })
  const updatePhone = (e) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 10)
    setForm({ ...form, phone: digits })
  }

  // Handle saved address selection
  const handleAddressSelect = (addrId) => {
    setSelectedAddressId(addrId)
    if (addrId === 'new') return
    const addr = savedAddresses.find((a) => a.id === addrId)
    if (addr) {
      setForm((prev) => ({
        ...prev,
        firstName: (addr.name || '').split(' ')[0] || prev.firstName,
        lastName: (addr.name || '').split(' ').slice(1).join(' ') || prev.lastName,
        phone: (addr.phone || '').replace(/\D/g, '').slice(-10) || prev.phone,
        line1: addr.address_line || '',
        city: addr.city || '',
        state: addr.state || '',
        pincode: addr.postal_code || '',
      }))
      if (addr.postal_code && /^\d{6}$/.test(addr.postal_code)) {
        checkPincode(addr.postal_code)
      }
    }
  }

  // Pincode validation
  const checkPincode = async (pin) => {
    const pincode = pin || form.pincode
    if (!/^\d{6}$/.test(pincode)) {
      setPincodeValid(null)
      setPincodeMessage('')
      setDeliveryEstimate(null)
      return
    }
    setPincodeChecking(true)
    setPincodeMessage('')
    try {
      const res = await fetch(`/api/pincode?pincode=${pincode}`)
      const data = await res.json()
      if (data.valid) {
        setPincodeValid(true)
        setPincodeMessage(`Delivery available to ${data.city}, ${data.state}`)
        setForm((prev) => ({
          ...prev,
          city: data.city || prev.city,
          state: data.state || prev.state,
          pincode: pincode,
        }))
        const minDays = Number(billing.estimatedDeliveryMin || 3)
        const maxDays = Number(billing.estimatedDeliveryMax || 7)
        const now = new Date()
        const minDate = addBusinessDays(now, minDays)
        const maxDate = addBusinessDays(now, maxDays)
        setDeliveryEstimate(`${formatDate(minDate)} - ${formatDate(maxDate)}`)
      } else {
        setPincodeValid(false)
        setPincodeMessage('Delivery not available to this pincode')
        setDeliveryEstimate(null)
      }
    } catch {
      setPincodeValid(null)
      setPincodeMessage('')
      setDeliveryEstimate(null)
    } finally {
      setPincodeChecking(false)
    }
  }

  const handlePincodeChange = (e) => {
    const val = e.target.value.replace(/\D/g, '').slice(0, 6)
    setForm({ ...form, pincode: val })
    if (val.length === 6) {
      checkPincode(val)
    } else {
      setPincodeValid(null)
      setPincodeMessage('')
      setDeliveryEstimate(null)
    }
  }

  const validateForm = () => {
    const required = ['firstName', 'lastName', 'email', 'phone', 'line1', 'city', 'state', 'pincode']
    if (required.some(field => !String(form[field] || '').trim())) {
      toast.error('Please fill all required fields')
      return false
    }
    if (!emailRegex.test(form.email.trim())) {
      toast.error('Please enter a valid email address')
      return false
    }
    if (!/^\d{10}$/.test(form.phone)) {
      toast.error('Phone number must be 10 digits')
      return false
    }
    return true
  }

  const handleSubmit = async () => {
    if (!validateForm()) return
    if (items.length === 0) {
      toast.error('Your cart is empty')
      return
    }
    if (!paymentReady || !window.Razorpay) {
      toast.error('Payment system is still loading. Please try again in a moment.')
      return
    }
    setLoading(true)
    try {
      const addressPayload = {
        ...form,
        email: form.email.trim(),
        phone: `+91${form.phone}`,
      }
      const orderRes = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items,
          address: addressPayload,
          shipping: 'default',
          coupon,
          paymentMode,
        }),
      })
      const orderData = await orderRes.json()
      if (!orderData.orderId) throw new Error('Order creation failed')

      const payRes = await fetch('/api/payment/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: orderData.orderId }),
      })
      const payData = await payRes.json()

      const rzpDescription = isCod
        ? `COD Prepay for Order ${orderData.orderNumber}`
        : `Order ${orderData.orderNumber}`

      const rzp = new window.Razorpay({
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: payData.amount,
        currency: payData.currency,
        order_id: payData.razorpayOrderId,
        name: 'DRIP DROP',
        description: rzpDescription,
        prefill: {
          name: `${form.firstName} ${form.lastName}`,
          email: form.email.trim(),
          contact: `+91${form.phone}`,
        },
        theme: { color: '#111111' },
        handler: async function handler(response) {
          const verifyRes = await fetch('/api/payment/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...response, orderId: orderData.orderId }),
          })
          const verifyData = await verifyRes.json()
          if (verifyData.success) {
            clearCart()
            router.push(`/order-success?orderId=${orderData.orderId}&orderNumber=${orderData.orderNumber}`)
          } else {
            toast.error('Payment verification failed')
          }
        },
      })
      rzp.open()
    } catch {
      toast.error('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const buttonLabel = isCod
    ? `Pay ${fmt(codPrepayTotal)} (COD Prepay)`
    : `Pay ${fmt(total)}`

  return (
    <div className="checkout-shell">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" onLoad={() => setPaymentReady(true)} />
      <div className="checkout-page checkout-page-compact">
        <div className="checkout-form-side">
          <div style={{ display: 'inline-block', marginBottom: 40 }}>
            <Logo />
          </div>

          <div className="checkout-section">
            <div className="checkout-section-title">Delivery Address</div>

            {isLoggedIn && savedAddresses.length > 0 && (
              <div className="checkout-saved-addresses">
                <label className="form-label" style={{ marginBottom: 12 }}>Choose a saved address</label>
                <div className="saved-address-options">
                  {savedAddresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      className={`saved-address-option${selectedAddressId === addr.id ? ' active' : ''}`}
                      onClick={() => handleAddressSelect(addr.id)}
                    >
                      <strong>{addr.name}</strong>
                      <span>{addr.address_line}, {addr.city}, {addr.state} - {addr.postal_code}</span>
                    </button>
                  ))}
                  <button
                    type="button"
                    className={`saved-address-option${selectedAddressId === 'new' ? ' active' : ''}`}
                    onClick={() => handleAddressSelect('new')}
                  >
                    <strong>+ New Address</strong>
                    <span>Enter a different delivery address</span>
                  </button>
                </div>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              {[['firstName', 'First Name'], ['lastName', 'Last Name']].map(([field, label]) => (
                <div className="form-group" key={field}>
                  <label className="form-label">{label} *</label>
                  <input className="form-input" value={form[field]} onChange={update(field)} placeholder={label} />
                </div>
              ))}
            </div>

            <div className="form-group">
              <label className="form-label">Email Address *</label>
              <input className="form-input" type="email" value={form.email} onChange={update('email')} placeholder="you@email.com" />
            </div>

            <div className="form-group">
              <label className="form-label">Phone Number *</label>
              <div style={{ display: 'grid', gridTemplateColumns: '70px 1fr', gap: 8 }}>
                <input className="form-input" value="+91" readOnly />
                <input className="form-input" value={form.phone} onChange={updatePhone} maxLength={10} inputMode="numeric" placeholder="10 digit number" />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Address Line 1 *</label>
              <input className="form-input" value={form.line1} onChange={update('line1')} placeholder="Address Line 1" />
            </div>
            <div className="form-group">
              <label className="form-label">Address Line 2 (Optional)</label>
              <input className="form-input" value={form.line2} onChange={update('line2')} placeholder="Address Line 2 (Optional)" />
            </div>

            <div className="form-group">
              <label className="form-label">PIN Code *</label>
              <div style={{ position: 'relative' }}>
                <input className="form-input" value={form.pincode} onChange={handlePincodeChange} maxLength={6} inputMode="numeric" placeholder="6-digit PIN code" />
                {pincodeChecking && (
                  <span style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 12, color: 'var(--text-3)' }}>Checking...</span>
                )}
              </div>
              {pincodeMessage && (
                <div style={{ marginTop: 6, fontSize: 12, color: pincodeValid ? '#16a34a' : '#dc2626', fontWeight: 500 }}>
                  {pincodeMessage}
                </div>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div className="form-group">
                <label className="form-label">City *</label>
                <input className="form-input" value={form.city} onChange={update('city')} placeholder="City" />
              </div>
              <div className="form-group">
                <label className="form-label">State *</label>
                <input className="form-input" value={form.state} onChange={update('state')} placeholder="State" />
              </div>
            </div>
          </div>

          <div className="checkout-section">
            <div className="checkout-section-title">Shipping</div>
            <div style={{ padding: '16px 20px', border: '1px solid var(--border-2)', background: 'var(--bg-2)' }}>
              <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text)' }}>
                {billing.shippingEnabled ? 'Standard shipping' : 'Shipping disabled'}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 4 }}>
                {billing.shippingEnabled ? 'Applied using the default shipping rate from billing settings.' : 'No shipping charge will be applied to this order.'}
              </div>
              <div style={{ fontWeight: 600, color: 'var(--text)', marginTop: 8 }}>
                {billing.shippingEnabled ? (shippingCost === 0 ? 'FREE' : fmt(shippingCost)) : 'Not applied'}
              </div>
              {deliveryEstimate && (
                <div className="checkout-delivery-estimate">
                  Estimated delivery: <strong>{deliveryEstimate}</strong>
                </div>
              )}
            </div>
          </div>

          <div className="checkout-section">
            <div className="checkout-section-title">Payment Method</div>
            <div className="checkout-payment-methods">
              <button
                type="button"
                className={`checkout-payment-method${paymentMode === 'razorpay' ? ' active' : ''}`}
                onClick={() => setPaymentMode('razorpay')}
              >
                <div className="checkout-payment-method-label">Pay Online</div>
                <div className="checkout-payment-method-desc">Full payment via Razorpay</div>
              </button>
              {billing.codEnabled !== false && (
                <button
                  type="button"
                  className={`checkout-payment-method${paymentMode === 'cod' ? ' active' : ''}`}
                  onClick={() => setPaymentMode('cod')}
                >
                  <div className="checkout-payment-method-label">Cash on Delivery</div>
                  <div className="checkout-payment-method-desc">Prepay {fmt(codPrepayPerItem)}/item</div>
                </button>
              )}
            </div>
            {isCod && (
              <div className="checkout-cod-info">
                COD selected: You will prepay <strong>{fmt(codPrepayTotal)}</strong> ({fmt(codPrepayPerItem)} x {totalItemCount} items) now via Razorpay. The remaining <strong>{fmt(total - codPrepayTotal)}</strong> is payable on delivery.
              </div>
            )}
          </div>

          <button className="checkout-btn" onClick={handleSubmit} disabled={loading}>
            <span>{loading ? 'Processing...' : buttonLabel}</span>
            {loading ? <span className="btn-spinner" aria-hidden="true" /> : null}
          </button>
        </div>

        <div className="checkout-summary-side">
          <div className="checkout-section-title" style={{ marginBottom: 32 }}>Order Summary</div>
          {items.map(item => (
            <div key={item.key} style={{ display: 'flex', gap: 16, marginBottom: 24, paddingBottom: 24, borderBottom: '1px solid var(--border)' }}>
              <div style={{ width: 72, height: 90, background: 'var(--bg-3)', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {item.image ? (
                  <Image src={item.image} alt={item.name} width={72} height={90} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <span style={{ fontSize: 10, color: 'var(--text-4)' }}>IMG</span>
                )}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 11, color: 'var(--gold)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>{item.brand}</div>
                <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)', margin: '4px 0' }}>{item.name}</div>
                {item.variant?.size && <div style={{ fontSize: 12, color: 'var(--text-3)' }}>Size: {item.variant.size}</div>}
                <div style={{ fontSize: 13, color: 'var(--text)', marginTop: 8 }}>Qty: {item.quantity} x {fmt(item.price)}</div>
              </div>
            </div>
          ))}
          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 24 }}>
            {[['Subtotal', fmt(subtotal)], discountAmount > 0 ? ['Discount', `-${fmt(discountAmount)}`] : null, [billing.taxEnabled ? `Tax (${billing.taxRate}%)` : 'Tax', billing.taxEnabled ? fmt(gst) : 'Not applied'], ['Shipping', billing.shippingEnabled ? (shippingCost === 0 ? 'FREE' : fmt(shippingCost)) : 'Not applied']].filter(Boolean).map(([label, value]) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, fontSize: 14, color: 'var(--text-2)' }}>
                  <span>{label}</span><span>{value}</span>
                </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--border)', fontFamily: "'Playfair Display', serif", fontSize: 20, fontWeight: 700, color: 'var(--text)' }}>
              <span>Total</span><span>{fmt(total)}</span>
            </div>
            {isCod && (
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12, fontSize: 13, color: 'var(--gold)', fontWeight: 600 }}>
                <span>COD Prepay (pay now)</span><span>{fmt(codPrepayTotal)}</span>
              </div>
            )}
            {deliveryEstimate && (
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12, fontSize: 13, color: '#16a34a', fontWeight: 500 }}>
                <span>Est. Delivery</span><span>{deliveryEstimate}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
