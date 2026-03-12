'use client'

export function AdminCard({ title, children, actions = null }) {
  return (
    <section className="admin-card-v2">
      <div className="admin-section-header-row">
        <h2>{title}</h2>
        {actions}
      </div>
      {children}
    </section>
  )
}

export function AdminEmpty({ children }) {
  return <div className="admin-empty">{children}</div>
}

export function DetailItem({ label, value }) {
  return (
    <div className="admin-detail-item">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}
