'use client'

import { useState } from 'react'
import { Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Logo from '@/components/Logo'
import toast from 'react-hot-toast'

function AdminLoginPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const nextPath = searchParams.get('next') || '/admin'

  const submit = async () => {
    if (!email || !password) {
      toast.error('Email and password are required')
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Login failed')
      if (data?.admin?.role !== 'admin') throw new Error('Admin access required')

      router.replace(nextPath)
      router.refresh()
    } catch (err) {
      toast.error(err.message || 'Login failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="admin-auth-screen">
      <div className="admin-auth-card">
        <div className="admin-auth-logo">
          <Logo showIcon={false} />
        </div>
        <h1 className="admin-auth-title">Admin Login</h1>
        <p className="admin-auth-copy">
          Sign in with your admin account.
        </p>

        <div className="form-group">
          <label className="form-label">Email</label>
          <input
            className="form-input"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
            autoComplete="email"
          />
        </div>

        <div className="form-group">
          <label className="form-label">Password</label>
          <input
            className="form-input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
            autoComplete="current-password"
          />
        </div>

        <button className="btn-primary admin-auth-submit" onClick={submit} disabled={submitting}>
          <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
        </button>
      </div>
    </div>
  )
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>Loading...</div>}>
      <AdminLoginPageContent />
    </Suspense>
  )
}
