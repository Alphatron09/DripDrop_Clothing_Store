import { query } from '@/lib/db'
import { ensureCommerceSchema } from '@/lib/db/commerceSchema'
import { STORE_SUPPORT } from '@/lib/site-config'

const hasDb = () => Boolean(process.env.DATABASE_URL)

const defaultNotificationEmail = process.env.ADMIN_NOTIFICATION_EMAIL || process.env.ADMIN_EMAIL || STORE_SUPPORT.email

export const DEFAULT_STORE_SETTINGS = {
  adminNotificationEmail: defaultNotificationEmail,
  supportEmail: STORE_SUPPORT.email,
  supportPhone: STORE_SUPPORT.phone,
  supportHours: STORE_SUPPORT.hours,
}

const normalizeValue = (value = {}) => ({
  adminNotificationEmail: String(value.adminNotificationEmail || defaultNotificationEmail).trim().toLowerCase(),
  supportEmail: String(value.supportEmail || STORE_SUPPORT.email).trim().toLowerCase(),
  supportPhone: String(value.supportPhone || STORE_SUPPORT.phone).trim(),
  supportHours: String(value.supportHours || STORE_SUPPORT.hours).trim(),
})

const ensureStoreSettingsTable = async () => {
  await query(
    `CREATE TABLE IF NOT EXISTS site_settings (
      key         VARCHAR(80) PRIMARY KEY,
      value       JSONB NOT NULL DEFAULT '{}'::jsonb,
      updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`
  )
}

export async function getStoreSettings() {
  if (!hasDb()) return { ...DEFAULT_STORE_SETTINGS }

  await ensureCommerceSchema()
  await ensureStoreSettingsTable()
  const res = await query('SELECT value FROM site_settings WHERE key = $1 LIMIT 1', ['store_settings'])
  if (!res.rows.length) return { ...DEFAULT_STORE_SETTINGS }
  return normalizeValue(res.rows[0].value || {})
}

export async function saveStoreSettings(input) {
  if (!hasDb()) return normalizeValue(input)

  await ensureCommerceSchema()
  await ensureStoreSettingsTable()
  const value = normalizeValue(input)
  await query(
    `INSERT INTO site_settings (key, value, updated_at)
     VALUES ($1, $2::jsonb, NOW())
     ON CONFLICT (key) DO UPDATE
       SET value = EXCLUDED.value,
           updated_at = NOW()`,
    ['store_settings', JSON.stringify(value)]
  )
  return value
}
