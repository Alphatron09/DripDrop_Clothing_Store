import { query } from '@/lib/db'
import { ensureCommerceSchema } from '@/lib/db/commerceSchema'

export async function createReturnRequest({ orderId, userId, guestEmail, items, reason }) {
  await ensureCommerceSchema()
  const res = await query(
    `INSERT INTO return_requests (order_id, user_id, guest_email, items, reason)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [orderId, userId || null, guestEmail || null, items ? JSON.stringify(items) : null, reason]
  )
  return res.rows[0]
}

export async function listUserReturns(userId) {
  if (!userId) return []
  await ensureCommerceSchema()
  const res = await query(
    `SELECT rr.*, o.order_number
     FROM return_requests rr
     LEFT JOIN orders o ON o.id = rr.order_id
     WHERE rr.user_id = $1
     ORDER BY rr.created_at DESC`,
    [userId]
  )
  return res.rows || []
}

export async function listReturnsByEmail(email) {
  if (!email) return []
  await ensureCommerceSchema()
  const res = await query(
    `SELECT rr.*, o.order_number
     FROM return_requests rr
     LEFT JOIN orders o ON o.id = rr.order_id
     WHERE LOWER(rr.guest_email) = $1
     ORDER BY rr.created_at DESC`,
    [email.trim().toLowerCase()]
  )
  return res.rows || []
}

export async function listAllReturns() {
  await ensureCommerceSchema()
  const res = await query(
    `SELECT rr.*, o.order_number,
       COALESCE(u.name, rr.guest_email) AS customer_name
     FROM return_requests rr
     LEFT JOIN orders o ON o.id = rr.order_id
     LEFT JOIN users u ON u.id = rr.user_id
     ORDER BY rr.created_at DESC
     LIMIT 100`
  )
  return res.rows || []
}

export async function updateReturnStatus(id, status, adminNotes) {
  await ensureCommerceSchema()
  const res = await query(
    `UPDATE return_requests SET status = $1, admin_notes = COALESCE($2, admin_notes)
     WHERE id = $3 RETURNING *`,
    [status, adminNotes || null, id]
  )
  return res.rows[0] || null
}
