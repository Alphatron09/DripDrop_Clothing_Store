'use client'

import { useEffect, useState } from 'react'
import { AdminCard, AdminEmpty } from '@/components/admin/AdminCard'

const money = (value) => `Rs. ${Number(value || 0).toLocaleString('en-IN')}`

export default function AdminDashboardPanel({ dashboard }) {
  const [extraMetrics, setExtraMetrics] = useState({ newsletterSubscribers: 0, pendingStockNotifications: 0 })

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/admin/dashboard')
        const data = await res.json()
        if (data.newsletterSubscribers != null || data.pendingStockNotifications != null) {
          setExtraMetrics({
            newsletterSubscribers: data.newsletterSubscribers || 0,
            pendingStockNotifications: data.pendingStockNotifications || 0,
          })
        }
      } catch {}
    }
    load()
  }, [])

  return (
    <section className="admin-section-stack">
      <div className="admin-metric-grid">
        <MetricCard label="Total Revenue" value={money(dashboard.totals.revenue)} />
        <MetricCard label="Today's Revenue" value={money(dashboard.totals.todayRevenue)} />
        <MetricCard label="Total Orders" value={Number(dashboard.totals.orders || 0).toLocaleString('en-IN')} />
        <MetricCard label="Orders Completed" value={Number(dashboard.totals.completedOrders || 0).toLocaleString('en-IN')} />
        <MetricCard label="Newsletter Subscribers" value={Number(extraMetrics.newsletterSubscribers || 0).toLocaleString('en-IN')} />
        <MetricCard label="Stock Notify Requests" value={Number(extraMetrics.pendingStockNotifications || 0).toLocaleString('en-IN')} />
      </div>

      <div className="admin-grid-two">
        <AdminCard title="Orders by Status">
          <StatusList
            items={dashboard.ordersByStatus.map((item) => ({
              label: item.status,
              value: item.count,
            }))}
            emptyText="No orders yet."
          />
        </AdminCard>

        <AdminCard title="Low Stock">
          <StatusList
            items={dashboard.lowStockProducts.map((item) => ({
              label: `${item.name} / ${item.size}`,
              value: item.stock,
            }))}
            emptyText="No low stock products."
          />
        </AdminCard>
      </div>

      <AdminCard title="Top Selling Products">
        <StatusList
          items={dashboard.topSellingProducts.map((item) => ({
            label: item.name,
            value: item.total_units,
          }))}
          emptyText="No sales yet."
        />
      </AdminCard>
    </section>
  )
}

function MetricCard({ label, value }) {
  return (
    <div className="admin-metric-card-v2">
      <p>{label}</p>
      <strong>{value}</strong>
    </div>
  )
}

function StatusList({ items, emptyText }) {
  if (!items.length) return <AdminEmpty>{emptyText}</AdminEmpty>

  return (
    <div className="admin-list-stack">
      {items.map((item) => (
        <div key={`${item.label}-${item.value}`} className="admin-list-row">
          <span>{item.label}</span>
          <strong>{item.value}</strong>
        </div>
      ))}
    </div>
  )
}
