import { query } from '@/lib/db'
import { ensureCommerceSchema } from '@/lib/db/commerceSchema'

export async function listUserAddresses(userId) {
  if (!userId) return []
  await ensureCommerceSchema()
  const res = await query(
    'SELECT * FROM addresses WHERE user_id = $1 ORDER BY created_at DESC',
    [userId]
  )
  return res.rows || []
}

export async function createAddress(userId, data) {
  await ensureCommerceSchema()
  const res = await query(
    `INSERT INTO addresses (user_id, name, phone, address_line, city, state, postal_code, country)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [
      userId,
      String(data.name || '').trim(),
      String(data.phone || '').trim(),
      String(data.addressLine || data.line1 || '').trim(),
      String(data.city || '').trim(),
      String(data.state || '').trim(),
      String(data.postalCode || data.pincode || '').trim(),
      String(data.country || 'India').trim(),
    ]
  )
  return res.rows[0]
}

export async function updateAddress(id, userId, data) {
  await ensureCommerceSchema()
  const sets = []
  const values = []
  let idx = 1

  if (data.name !== undefined) { sets.push(`name = $${idx++}`); values.push(String(data.name).trim()) }
  if (data.phone !== undefined) { sets.push(`phone = $${idx++}`); values.push(String(data.phone).trim()) }
  if (data.addressLine !== undefined || data.line1 !== undefined) { sets.push(`address_line = $${idx++}`); values.push(String(data.addressLine || data.line1 || '').trim()) }
  if (data.city !== undefined) { sets.push(`city = $${idx++}`); values.push(String(data.city).trim()) }
  if (data.state !== undefined) { sets.push(`state = $${idx++}`); values.push(String(data.state).trim()) }
  if (data.postalCode !== undefined || data.pincode !== undefined) { sets.push(`postal_code = $${idx++}`); values.push(String(data.postalCode || data.pincode || '').trim()) }

  if (!sets.length) return null
  values.push(id, userId)
  const res = await query(
    `UPDATE addresses SET ${sets.join(', ')} WHERE id = $${idx} AND user_id = $${idx + 1} RETURNING *`,
    values
  )
  return res.rows[0] || null
}

export async function deleteAddress(id, userId) {
  await ensureCommerceSchema()
  const res = await query('DELETE FROM addresses WHERE id = $1 AND user_id = $2 RETURNING id', [id, userId])
  return Boolean(res.rows[0])
}
