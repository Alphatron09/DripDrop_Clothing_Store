import { query } from '@/lib/db'

const hasDb = () => Boolean(process.env.DATABASE_URL)

export async function subscribeStockNotification(email, productId, variantSize) {
  if (!hasDb()) return { success: true }
  try {
    await query(
      `INSERT INTO stock_notifications (email, product_id, variant_size)
       VALUES ($1, $2, $3)
       ON CONFLICT (email, product_id, variant_size) DO NOTHING`,
      [email.toLowerCase(), productId, variantSize || null]
    )
    return { success: true }
  } catch (err) {
    console.error('Stock notification subscribe error:', err)
    return { success: false, error: 'Failed to subscribe' }
  }
}

export async function getNotificationCount(productId) {
  if (!hasDb()) return 0
  try {
    const res = await query(
      `SELECT COUNT(*)::int AS count
       FROM stock_notifications
       WHERE product_id = $1 AND notified = false`,
      [productId]
    )
    return res.rows[0]?.count || 0
  } catch {
    return 0
  }
}

export async function getTotalPendingNotifications() {
  if (!hasDb()) return 0
  try {
    const res = await query(
      `SELECT COUNT(*)::int AS count FROM stock_notifications WHERE notified = false`
    )
    return res.rows[0]?.count || 0
  } catch {
    return 0
  }
}
