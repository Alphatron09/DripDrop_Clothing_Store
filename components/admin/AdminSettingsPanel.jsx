'use client'

import { AdminCard } from '@/components/admin/AdminCard'

export default function AdminSettingsPanel({ settings, setSettings, savingSettings, onSaveSettings }) {
  return (
    <section className="admin-section-stack">
      <AdminCard title="Store Settings">
        <div className="admin-form-grid">
          <div className="form-group">
            <label className="form-label">Admin Notification Email</label>
            <input className="form-input" type="email" value={settings.adminNotificationEmail} onChange={(event) => setSettings((current) => ({ ...current, adminNotificationEmail: event.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Support Email</label>
            <input className="form-input" type="email" value={settings.supportEmail} onChange={(event) => setSettings((current) => ({ ...current, supportEmail: event.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Support Phone</label>
            <input className="form-input" value={settings.supportPhone} onChange={(event) => setSettings((current) => ({ ...current, supportPhone: event.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Support Hours</label>
            <input className="form-input" value={settings.supportHours} onChange={(event) => setSettings((current) => ({ ...current, supportHours: event.target.value }))} />
          </div>
        </div>

        <div className="admin-action-row">
          <button type="button" className="btn-primary" onClick={onSaveSettings} disabled={savingSettings}>
            <span>{savingSettings ? 'Saving...' : 'Save Settings'}</span>
          </button>
        </div>
      </AdminCard>
    </section>
  )
}
