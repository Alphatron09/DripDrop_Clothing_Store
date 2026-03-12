import { query } from '@/lib/db'
import { ensureCommerceSchema } from '@/lib/db/commerceSchema'

const hasDb = () => Boolean(process.env.DATABASE_URL)

export async function listCoupons() {
  if (!hasDb()) return []
  await ensureCommerceSchema()
  const res = await query('SELECT * FROM coupons ORDER BY created_at DESC')
  return res.rows || []
}

export async function getCouponByCode(code) {
  if (!hasDb()) return null
  await ensureCommerceSchema()
  const res = await query('SELECT * FROM coupons WHERE UPPER(code) = $1 LIMIT 1', [String(code).trim().toUpperCase()])
  return res.rows[0] || null
}

export async function createCoupon({ code, type, value, minOrderAmount, maxUses, expiresAt }) {
  await ensureCommerceSchema()
  const res = await query(
    `INSERT INTO coupons (code, type, value, min_order_amount, max_uses, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [
      String(code).trim().toUpperCase(),
      type || 'percent',
      Number(value || 0),
      Number(minOrderAmount || 0),
      maxUses ? Number(maxUses) : null,
      expiresAt || null,
    ]
  )
  return res.rows[0]
}

export async function updateCoupon(id, fields) {
  await ensureCommerceSchema()
  const sets = []
  const values = []
  let idx = 1

  if (fields.code !== undefined) { sets.push(`code = $${idx++}`); values.push(String(fields.code).trim().toUpperCase()) }
  if (fields.type !== undefined) { sets.push(`type = $${idx++}`); values.push(fields.type) }
  if (fields.value !== undefined) { sets.push(`value = $${idx++}`); values.push(Number(fields.value)) }
  if (fields.minOrderAmount !== undefined) { sets.push(`min_order_amount = $${idx++}`); values.push(Number(fields.minOrderAmount)) }
  if (fields.maxUses !== undefined) { sets.push(`max_uses = $${idx++}`); values.push(fields.maxUses ? Number(fields.maxUses) : null) }
  if (fields.isActive !== undefined) { sets.push(`is_active = $${idx++}`); values.push(Boolean(fields.isActive)) }
  if (fields.expiresAt !== undefined) { sets.push(`expires_at = $${idx++}`); values.push(fields.expiresAt || null) }

  if (!sets.length) return null
  values.push(id)
  const res = await query(`UPDATE coupons SET ${sets.join(', ')} WHERE id = $${idx} RETURNING *`, values)
  return res.rows[0] || null
}

export async function deleteCoupon(id) {
  await ensureCommerceSchema()
  const res = await query('DELETE FROM coupons WHERE id = $1 RETURNING id', [id])
  return Boolean(res.rows[0])
}

export async function incrementCouponUsage(code) {
  if (!hasDb()) return
  await ensureCommerceSchema()
  await query('UPDATE coupons SET current_uses = current_uses + 1 WHERE UPPER(code) = $1', [String(code).trim().toUpperCase()])
}

export async function validateDbCoupon(code, subtotalPaise) {
  const coupon = await getCouponByCode(code)
  if (!coupon) return null

  if (!coupon.is_active) return { valid: false, message: 'Coupon is not active' }
  if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) return { valid: false, message: 'Coupon has expired' }
  if (coupon.max_uses && coupon.current_uses >= coupon.max_uses) return { valid: false, message: 'Coupon usage limit reached' }

  const minAmountPaise = Number(coupon.min_order_amount || 0) * 100
  if (subtotalPaise < minAmountPaise) {
    return { valid: false, message: `Minimum order amount: Rs. ${Number(coupon.min_order_amount || 0).toLocaleString('en-IN')}` }
  }

  let discountPaise = 0
  if (coupon.type === 'percent') {
    discountPaise = Math.round(subtotalPaise * (Number(coupon.value) / 100))
  } else if (coupon.type === 'fixed') {
    discountPaise = Math.min(Number(coupon.value) * 100, subtotalPaise)
  }

  const discountFraction = subtotalPaise > 0 ? discountPaise / subtotalPaise : 0

  return {
    valid: true,
    code: coupon.code,
    discount: discountFraction,
    discountPaise,
    message: coupon.type === 'percent'
      ? `${Number(coupon.value)}% discount applied!`
      : `Rs. ${Number(coupon.value).toLocaleString('en-IN')} discount applied!`,
  }
}
