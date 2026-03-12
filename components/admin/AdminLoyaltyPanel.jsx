'use client'

import { useEffect, useState } from 'react'
import { AdminCard, AdminEmpty } from '@/components/admin/AdminCard'

export default function AdminLoyaltyPanel() {
  const [topUsers, setTopUsers] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/loyalty?mode=admin-top')
        const data = await res.json()
        setTopUsers(data.users || [])
      } catch {} finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  if (loading) return <AdminCard title="Loyalty Points"><p>Loading...</p></AdminCard>

  return (
    <section className="admin-section-stack">
      <AdminCard title="Loyalty Points Program">
        <div className="admin-loyalty-config">
          <div className="form-group">
            <label>Points earn rate</label>
            <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>1 point per Rs. 100 spent</p>
          </div>
          <div className="form-group">
            <label>Points value</label>
            <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>1 point = Rs. 1 discount</p>
          </div>
        </div>
        <p style={{ fontSize: 13, color: 'var(--text-3)' }}>
          Points are automatically earned when orders are delivered. Customers can redeem points at checkout.
        </p>
      </AdminCard>

      <AdminCard title="Top Customers by Points">
        {topUsers.length === 0 ? (
          <AdminEmpty>No loyalty activity yet.</AdminEmpty>
        ) : (
          <div className="admin-list-stack">
            {topUsers.map((user) => (
              <div key={user.user_id} className="admin-list-row">
                <div>
                  <span style={{ fontWeight: 600 }}>{user.user_name}</span>
                  <span style={{ fontSize: 12, color: 'var(--text-3)', marginLeft: 8 }}>{user.email}</span>
                </div>
                <strong>{Number(user.total_points).toLocaleString('en-IN')} pts</strong>
              </div>
            ))}
          </div>
        )}
      </AdminCard>
    </section>
  )
}
