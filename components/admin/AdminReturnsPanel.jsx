'use client'

import { useEffect, useState } from 'react'
import { AdminCard, AdminEmpty } from '@/components/admin/AdminCard'
import toast from 'react-hot-toast'

const STATUS_OPTIONS = ['pending', 'approved', 'rejected', 'completed']

export default function AdminReturnsPanel() {
  const [returns, setReturns] = useState([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(null)

  const loadReturns = async () => {
    try {
      const res = await fetch('/api/admin/returns')
      const data = await res.json()
      setReturns(data.returns || [])
    } catch {} finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadReturns()
  }, [])

  const updateStatus = async (returnId, status, adminNotes) => {
    setUpdating(returnId)
    try {
      const res = await fetch('/api/admin/returns', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: returnId, status, adminNotes }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || 'Failed to update')
      }
      toast.success(`Return ${status}`)
      await loadReturns()
    } catch (err) {
      toast.error(err.message || 'Failed to update return')
    } finally {
      setUpdating(null)
    }
  }

  if (loading) return <AdminCard title="Returns"><p>Loading...</p></AdminCard>

  return (
    <section className="admin-section-stack">
      <AdminCard title="Return Requests">
        {returns.length === 0 ? (
          <AdminEmpty>No return requests yet.</AdminEmpty>
        ) : (
          <div className="admin-list-stack">
            {returns.map((ret) => (
              <div key={ret.id} className="admin-return-card">
                <div className="admin-return-header">
                  <div>
                    <strong>Order #{ret.order_number || 'N/A'}</strong>
                    <span className={`admin-return-status status-${ret.status}`}>{ret.status}</span>
                  </div>
                  <span style={{ fontSize: 12, color: 'var(--text-3)' }}>
                    {new Date(ret.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                </div>

                <div style={{ fontSize: 13, color: 'var(--text-2)', margin: '8px 0' }}>
                  <strong>Reason:</strong> {ret.reason}
                </div>

                {ret.guest_email && (
                  <div style={{ fontSize: 12, color: 'var(--text-3)' }}>
                    Email: {ret.guest_email}
                  </div>
                )}

                {ret.items && (
                  <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 4 }}>
                    Items: {typeof ret.items === 'string' ? ret.items : JSON.stringify(ret.items)}
                  </div>
                )}

                {ret.admin_notes && (
                  <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 4, fontStyle: 'italic' }}>
                    Admin notes: {ret.admin_notes}
                  </div>
                )}

                {ret.status === 'pending' && (
                  <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                    <button
                      className="btn-primary"
                      style={{ fontSize: 12, padding: '6px 16px' }}
                      onClick={() => updateStatus(ret.id, 'approved')}
                      disabled={updating === ret.id}
                    >
                      <span>Approve</span>
                    </button>
                    <button
                      className="btn-ghost"
                      style={{ fontSize: 12, padding: '6px 16px', color: '#c00' }}
                      onClick={() => {
                        const notes = window.prompt('Reason for rejection (optional):')
                        updateStatus(ret.id, 'rejected', notes || '')
                      }}
                      disabled={updating === ret.id}
                    >
                      Reject
                    </button>
                  </div>
                )}

                {ret.status === 'approved' && (
                  <div style={{ marginTop: 12 }}>
                    <button
                      className="btn-ghost"
                      style={{ fontSize: 12, padding: '6px 16px' }}
                      onClick={() => updateStatus(ret.id, 'completed')}
                      disabled={updating === ret.id}
                    >
                      Mark Completed
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </AdminCard>
    </section>
  )
}
