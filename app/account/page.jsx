'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import Script from 'next/script'
import StorefrontShell from '@/components/StorefrontShell'
import toast from 'react-hot-toast'
import { Suspense } from 'react'

const initialForm = {
  email: '',
  password: '',
  firstName: '',
  lastName: '',
  phone: '',
}

function AccountContent() {
  const searchParams = useSearchParams()
  const resetToken = searchParams.get('reset')

  const [tab, setTab] = useState('login')
  const [form, setForm] = useState(initialForm)
  const [session, setSession] = useState(null)
  const [loadingSession, setLoadingSession] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [loyalty, setLoyalty] = useState({ balance: 0, history: [] })

  // Forgot password state
  const [forgotMode, setForgotMode] = useState(false)
  const [forgotEmail, setForgotEmail] = useState('')
  const [forgotSubmitting, setForgotSubmitting] = useState(false)

  // Reset password state
  const [resetMode, setResetMode] = useState(false)
  const [resetPassword, setResetPassword] = useState('')
  const [resetConfirm, setResetConfirm] = useState('')
  const [resetSubmitting, setResetSubmitting] = useState(false)

  // Address book state
  const [addresses, setAddresses] = useState([])
  const [addressForm, setAddressForm] = useState(null)
  const [savingAddress, setSavingAddress] = useState(false)

  // Google Sign-In
  const googleBtnRef = useRef(null)

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }))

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
      setLoadingSession(false)
    }
  }

  useEffect(() => {
    loadSession()
  }, [])

  // Detect reset token from URL
  useEffect(() => {
    if (resetToken) {
      setResetMode(true)
    }
  }, [resetToken])

  // Load loyalty when logged in
  useEffect(() => {
    if (!session) return
    const loadLoyalty = async () => {
      try {
        const res = await fetch('/api/loyalty')
        if (res.ok) {
          const data = await res.json()
          setLoyalty({ balance: data.balance || 0, history: data.history || [] })
        }
      } catch {}
    }
    loadLoyalty()
  }, [session])

  // Load addresses when logged in
  useEffect(() => {
    if (!session) return
    const loadAddresses = async () => {
      try {
        const res = await fetch('/api/addresses')
        if (res.ok) {
          const data = await res.json()
          setAddresses(data.addresses || [])
        }
      } catch {}
    }
    loadAddresses()
  }, [session])

  // Google Sign-In callback
  const handleGoogleCallback = useCallback(async (response) => {
    try {
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: response.credential }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Google sign-in failed')
      setSession(data.user || null)
      toast.success('Signed in with Google')
      await loadSession()
    } catch (error) {
      toast.error(error.message || 'Google sign-in failed')
    }
  }, [])

  // Initialize Google Sign-In button
  useEffect(() => {
    if (session || loadingSession) return
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID
    if (!clientId) return

    const initGoogle = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: handleGoogleCallback,
      })
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        width: 320,
        text: 'signin_with',
      })
    }

    if (window.google?.accounts?.id) {
      initGoogle()
    } else {
      window.__dripdrop_google_init = initGoogle
    }

    return () => { window.__dripdrop_google_init = null }
  }, [session, loadingSession, handleGoogleCallback])

  const handleSubmit = async () => {
    if (!form.email || !form.password) {
      toast.error('Email and password are required')
      return
    }
    if (tab === 'register' && (!form.firstName || !form.lastName)) {
      toast.error('First name and last name are required')
      return
    }
    if (tab === 'register') {
      if (form.password.length < 8) {
        toast.error('Password must be at least 8 characters')
        return
      }
      if (!/[A-Za-z]/.test(form.password)) {
        toast.error('Password must contain at least one letter')
        return
      }
      if (!/[0-9]/.test(form.password)) {
        toast.error('Password must contain at least one number')
        return
      }
    }

    setSubmitting(true)
    try {
      const endpoint = tab === 'login' ? '/api/auth/login' : '/api/auth/register'
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Authentication failed')

      setSession(data.user || null)
      setForm(initialForm)
      toast.success(tab === 'login' ? 'Signed in' : 'Account created')
      await loadSession()
    } catch (error) {
      toast.error(error.message || 'Authentication failed')
    } finally {
      setSubmitting(false)
    }
  }

  const handleForgotPassword = async () => {
    if (!forgotEmail || !forgotEmail.includes('@')) {
      toast.error('Please enter a valid email')
      return
    }
    setForgotSubmitting(true)
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Failed to send reset email')
      toast.success(data.message || 'If that email exists, a reset link has been sent.')
      setForgotMode(false)
      setForgotEmail('')
    } catch (error) {
      toast.error(error.message || 'Failed to send reset email')
    } finally {
      setForgotSubmitting(false)
    }
  }

  const handleResetPassword = async () => {
    if (!resetPassword || resetPassword.length < 8) {
      toast.error('Password must be at least 8 characters')
      return
    }
    if (resetPassword !== resetConfirm) {
      toast.error('Passwords do not match')
      return
    }
    setResetSubmitting(true)
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: resetToken, newPassword: resetPassword }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Failed to reset password')
      toast.success('Password reset successfully! You can now sign in.')
      setResetMode(false)
      setResetPassword('')
      setResetConfirm('')
      window.history.replaceState(null, '', '/account')
    } catch (error) {
      toast.error(error.message || 'Failed to reset password')
    } finally {
      setResetSubmitting(false)
    }
  }

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    setSession(null)
    toast.success('Signed out')
  }

  // Address handlers
  const saveAddress = async () => {
    if (!addressForm) return
    const { name, phone, addressLine, city, state, postalCode } = addressForm
    if (!name || !phone || !addressLine || !city || !state || !postalCode) {
      toast.error('Please fill all address fields')
      return
    }
    setSavingAddress(true)
    try {
      const method = addressForm.id ? 'PUT' : 'POST'
      const body = { ...addressForm }
      const res = await fetch('/api/addresses', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Failed to save address')
      toast.success(addressForm.id ? 'Address updated' : 'Address saved')
      setAddressForm(null)
      // Reload addresses
      const ares = await fetch('/api/addresses')
      if (ares.ok) {
        const ad = await ares.json()
        setAddresses(ad.addresses || [])
      }
    } catch (error) {
      toast.error(error.message || 'Failed to save address')
    } finally {
      setSavingAddress(false)
    }
  }

  const deleteAddress = async (id) => {
    if (!window.confirm('Delete this address?')) return
    try {
      const res = await fetch('/api/addresses', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      })
      if (!res.ok) throw new Error('Failed to delete')
      toast.success('Address removed')
      setAddresses((prev) => prev.filter((a) => a.id !== id))
    } catch {
      toast.error('Failed to delete address')
    }
  }

  // Reset password view
  if (resetMode && resetToken) {
    return (
      <StorefrontShell>
        <section style={{ minHeight: '70vh', display: 'grid', placeItems: 'center', padding: '60px 0' }}>
          <div style={{ width: '100%', maxWidth: 520 }}>
            <div className="admin-card" style={{ padding: 32 }}>
              <div style={{ textAlign: 'center', marginBottom: 28 }}>
                <p className="catalog-kicker" style={{ marginBottom: 10 }}>Account</p>
                <h1 className="catalog-title" style={{ marginBottom: 12 }}>Reset Password</h1>
                <p className="catalog-subtitle">Enter your new password below.</p>
              </div>
              <div className="form-group">
                <label className="form-label">New Password</label>
                <input className="form-input" type="password" value={resetPassword} onChange={(e) => setResetPassword(e.target.value)} placeholder="Minimum 8 characters" />
              </div>
              <div className="form-group" style={{ marginBottom: 28 }}>
                <label className="form-label">Confirm Password</label>
                <input className="form-input" type="password" value={resetConfirm} onChange={(e) => setResetConfirm(e.target.value)} placeholder="Re-enter password" />
              </div>
              <button className="btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={handleResetPassword} disabled={resetSubmitting}>
                <span>{resetSubmitting ? 'Resetting...' : 'Reset Password'}</span>
              </button>
              <div style={{ marginTop: 16, textAlign: 'center' }}>
                <button type="button" onClick={() => { setResetMode(false); window.history.replaceState(null, '', '/account') }} style={{ fontSize: 13, color: 'var(--text-3)', background: 'none', border: 'none', cursor: 'pointer' }}>
                  Back to sign in
                </button>
              </div>
            </div>
          </div>
        </section>
      </StorefrontShell>
    )
  }

  return (
    <StorefrontShell>
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onLoad={() => {
          if (window.__dripdrop_google_init) window.__dripdrop_google_init()
        }}
      />
      <section style={{ minHeight: '70vh', display: 'grid', placeItems: 'center', padding: '60px 0' }}>
        <div style={{ width: '100%', maxWidth: 520 }}>
          {loadingSession ? (
            <div className="admin-card" style={{ textAlign: 'center', padding: 32 }}>Loading account...</div>
          ) : session ? (
            <div className="admin-card" style={{ padding: 32 }}>
              <p className="catalog-kicker" style={{ marginBottom: 10 }}>Account</p>
              <h1 className="catalog-title" style={{ marginBottom: 12 }}>
                {session.name || `${session.firstName || ''} ${session.lastName || ''}`.trim() || 'Your Account'}
              </h1>
              <p className="catalog-subtitle" style={{ marginBottom: 28 }}>
                Signed in as {session.email}
              </p>

              <div style={{ display: 'grid', gap: 12, marginBottom: 28 }}>
                <div className="form-input" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>Name</span>
                  <strong>{session.name || `${session.firstName || ''} ${session.lastName || ''}`.trim() || 'Not set'}</strong>
                </div>
                <div className="form-input" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>Role</span>
                  <strong style={{ textTransform: 'capitalize' }}>{session.role || 'user'}</strong>
                </div>
                <div className="form-input" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>Phone</span>
                  <strong>{session.phone || 'Not set'}</strong>
                </div>
              </div>

              <div className="loyalty-section">
                <p className="catalog-kicker" style={{ marginBottom: 12 }}>Loyalty Points</p>
                <div className="loyalty-balance">
                  <div>
                    <div className="loyalty-balance-points">{Number(loyalty.balance).toLocaleString('en-IN')}</div>
                    <div className="loyalty-balance-label">Points Available</div>
                  </div>
                  <div>
                    <div className="loyalty-balance-value">Worth Rs. {Number(loyalty.balance).toLocaleString('en-IN')}</div>
                    <div className="loyalty-balance-label">Redeemable at checkout</div>
                  </div>
                </div>
                {loyalty.history.length > 0 && (
                  <div className="loyalty-history">
                    {loyalty.history.slice(0, 5).map((entry) => (
                      <div key={entry.id} className="loyalty-history-row">
                        <span className="loyalty-history-desc">{entry.description || entry.type}</span>
                        <span className={`loyalty-history-points ${entry.type}`}>
                          {entry.points > 0 ? '+' : ''}{entry.points} pts
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Saved Addresses */}
              <div className="address-book-section">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <p className="catalog-kicker">Saved Addresses</p>
                  <button type="button" className="btn-ghost" style={{ fontSize: 12, padding: '6px 14px' }} onClick={() => setAddressForm({ name: '', phone: '', addressLine: '', city: '', state: '', postalCode: '', country: 'India' })}>
                    + Add Address
                  </button>
                </div>

                {addressForm && (
                  <div className="address-form-inline">
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                      <div className="form-group">
                        <label className="form-label">Full Name</label>
                        <input className="form-input" value={addressForm.name} onChange={(e) => setAddressForm({ ...addressForm, name: e.target.value })} placeholder="Full name" />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Phone</label>
                        <input className="form-input" value={addressForm.phone} onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })} placeholder="Phone number" />
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Address</label>
                      <input className="form-input" value={addressForm.addressLine} onChange={(e) => setAddressForm({ ...addressForm, addressLine: e.target.value })} placeholder="Street address" />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                      <div className="form-group">
                        <label className="form-label">City</label>
                        <input className="form-input" value={addressForm.city} onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })} placeholder="City" />
                      </div>
                      <div className="form-group">
                        <label className="form-label">State</label>
                        <input className="form-input" value={addressForm.state} onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })} placeholder="State" />
                      </div>
                      <div className="form-group">
                        <label className="form-label">PIN Code</label>
                        <input className="form-input" value={addressForm.postalCode} onChange={(e) => setAddressForm({ ...addressForm, postalCode: e.target.value })} placeholder="PIN" />
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                      <button className="btn-primary" style={{ fontSize: 12, padding: '8px 20px' }} onClick={saveAddress} disabled={savingAddress}>
                        <span>{savingAddress ? 'Saving...' : (addressForm.id ? 'Update' : 'Save Address')}</span>
                      </button>
                      <button type="button" className="btn-ghost" style={{ fontSize: 12, padding: '8px 14px' }} onClick={() => setAddressForm(null)}>Cancel</button>
                    </div>
                  </div>
                )}

                {addresses.length > 0 ? (
                  <div className="address-book-list">
                    {addresses.map((addr) => (
                      <div key={addr.id} className="address-book-card">
                        <div>
                          <strong>{addr.name}</strong>
                          <span style={{ fontSize: 12, color: 'var(--text-3)', marginLeft: 8 }}>{addr.phone}</span>
                        </div>
                        <div style={{ fontSize: 13, color: 'var(--text-2)', margin: '6px 0' }}>
                          {addr.address_line}, {addr.city}, {addr.state} - {addr.postal_code}
                        </div>
                        <div style={{ display: 'flex', gap: 10 }}>
                          <button type="button" className="btn-ghost" style={{ fontSize: 11, padding: '4px 10px' }} onClick={() => setAddressForm({ id: addr.id, name: addr.name, phone: addr.phone, addressLine: addr.address_line, city: addr.city, state: addr.state, postalCode: addr.postal_code, country: addr.country || 'India' })}>
                            Edit
                          </button>
                          <button type="button" style={{ fontSize: 11, padding: '4px 10px', background: 'none', border: '1px solid var(--border-2)', cursor: 'pointer', color: '#c00' }} onClick={() => deleteAddress(addr.id)}>
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : !addressForm ? (
                  <p style={{ fontSize: 13, color: 'var(--text-3)' }}>No saved addresses yet.</p>
                ) : null}
              </div>

              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 20 }}>
                <Link href="/orders" className="btn-primary"><span>View Orders</span></Link>
                <Link href="/wishlist" className="btn-ghost">Wishlist</Link>
                <button type="button" className="btn-ghost" onClick={handleLogout}>Sign Out</button>
              </div>
            </div>
          ) : forgotMode ? (
            <div className="admin-card" style={{ padding: 32 }}>
              <div style={{ textAlign: 'center', marginBottom: 28 }}>
                <p className="catalog-kicker" style={{ marginBottom: 10 }}>Account</p>
                <h1 className="catalog-title" style={{ marginBottom: 12 }}>Forgot Password</h1>
                <p className="catalog-subtitle">Enter your email and we will send you a reset link.</p>
              </div>
              <div className="form-group" style={{ marginBottom: 28 }}>
                <label className="form-label">Email Address</label>
                <input className="form-input" type="email" value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} placeholder="you@email.com" />
              </div>
              <button className="btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={handleForgotPassword} disabled={forgotSubmitting}>
                <span>{forgotSubmitting ? 'Sending...' : 'Send Reset Link'}</span>
              </button>
              <div style={{ marginTop: 16, textAlign: 'center' }}>
                <button type="button" onClick={() => setForgotMode(false)} style={{ fontSize: 13, color: 'var(--text-3)', background: 'none', border: 'none', cursor: 'pointer' }}>
                  Back to sign in
                </button>
              </div>
            </div>
          ) : (
            <div className="admin-card" style={{ padding: 32 }}>
              <div style={{ textAlign: 'center', marginBottom: 28 }}>
                <p className="catalog-kicker" style={{ marginBottom: 10 }}>Account</p>
                <h1 className="catalog-title" style={{ marginBottom: 12 }}>
                  {tab === 'login' ? 'Welcome Back' : 'Create Account'}
                </h1>
                <p className="catalog-subtitle">
                  {tab === 'login' ? 'Sign in to view your orders and checkout faster.' : 'Create an account to keep your details ready for future orders.'}
                </p>
              </div>

              {/* Google Sign-In Button */}
              {process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID && (
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 20 }}>
                  <div ref={googleBtnRef} />
                </div>
              )}

              {process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID && (
                <div className="auth-divider">
                  <span>or continue with email</span>
                </div>
              )}

              <div className="account-auth-toggle">
                {['login', 'register'].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setTab(value)}
                    className={`account-auth-toggle-btn${tab === value ? ' active' : ''}`}
                  >
                    {value === 'login' ? 'Sign In' : 'Register'}
                  </button>
                ))}
              </div>

              {tab === 'register' ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <input className="form-input" value={form.firstName} onChange={update('firstName')} placeholder="Rahul" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <input className="form-input" value={form.lastName} onChange={update('lastName')} placeholder="Mehta" />
                  </div>
                </div>
              ) : null}

              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input className="form-input" type="email" value={form.email} onChange={update('email')} placeholder="you@email.com" />
              </div>

              {tab === 'register' ? (
                <div className="form-group">
                  <label className="form-label">Phone Number</label>
                  <input className="form-input" value={form.phone} onChange={update('phone')} placeholder="+91 98XXXXXXXX" />
                </div>
              ) : null}

              <div className="form-group" style={{ marginBottom: tab === 'login' ? 8 : 28 }}>
                <label className="form-label">Password</label>
                <input className="form-input" type="password" value={form.password} onChange={update('password')} placeholder="Minimum 8 characters" />
              </div>

              {tab === 'login' && (
                <div style={{ marginBottom: 20, textAlign: 'right' }}>
                  <button type="button" onClick={() => setForgotMode(true)} style={{ fontSize: 13, color: 'var(--gold)', background: 'none', border: 'none', cursor: 'pointer' }}>
                    Forgot password?
                  </button>
                </div>
              )}

              <button className="btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={handleSubmit} disabled={submitting}>
                <span>{submitting ? 'Please wait...' : (tab === 'login' ? 'Sign In' : 'Create Account')}</span>
              </button>

              <div style={{ marginTop: 20, textAlign: 'center' }}>
                <Link href="/orders" style={{ fontSize: 13, color: 'var(--text)' }}>Track an order</Link>
              </div>
            </div>
          )}
        </div>
      </section>
    </StorefrontShell>
  )
}

export default function AccountPage() {
  return (
    <Suspense fallback={<StorefrontShell><div style={{ minHeight: '70vh', display: 'grid', placeItems: 'center' }}>Loading account...</div></StorefrontShell>}>
      <AccountContent />
    </Suspense>
  )
}
