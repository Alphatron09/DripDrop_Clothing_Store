import { query } from '@/lib/db'
import { ensureCommerceSchema } from '@/lib/db/commerceSchema'

const hasDb = () => Boolean(process.env.DATABASE_URL)

export async function getUserPointsBalance(userId) {
  if (!hasDb() || !userId) return 0
  await ensureCommerceSchema()
  const res = await query(
    'SELECT COALESCE(SUM(points), 0)::int AS balance FROM loyalty_points WHERE user_id = $1',
    [userId]
  )
  return Number(res.rows[0]?.balance || 0)
}

export async function getUserPointsHistory(userId, limit = 20) {
  if (!hasDb() || !userId) return []
  await ensureCommerceSchema()
  const res = await query(
    `SELECT id, points, type, description, order_id, created_at
     FROM loyalty_points
     WHERE user_id = $1
     ORDER BY created_at DESC
     LIMIT $2`,
    [userId, limit]
  )
  return res.rows || []
}

export async function addLoyaltyPoints({ userId, points, type, description, orderId }) {
  if (!hasDb() || !userId) return null
  await ensureCommerceSchema()
  const res = await query(
    `INSERT INTO loyalty_points (user_id, points, type, description, order_id)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [userId, points, type, description || null, orderId || null]
  )
  return res.rows[0]
}

export async function earnPointsForOrder({ userId, orderTotal, orderId }) {
  if (!userId || !orderTotal) return null
  // Default: 1 point per Rs.100 spent
  const pointsPerRupee = 1 / 100
  const points = Math.floor(orderTotal * pointsPerRupee)
  if (points <= 0) return null

  return addLoyaltyPoints({
    userId,
    points,
    type: 'earned',
    description: `Earned from order`,
    orderId,
  })
}

export async function redeemPoints({ userId, points, orderId }) {
  if (!userId || points <= 0) return null
  const balance = await getUserPointsBalance(userId)
  if (balance < points) return null

  return addLoyaltyPoints({
    userId,
    points: -points,
    type: 'redeemed',
    description: `Redeemed on order`,
    orderId,
  })
}

export async function getTopLoyaltyUsers(limit = 10) {
  if (!hasDb()) return []
  await ensureCommerceSchema()
  const res = await query(
    `SELECT
       lp.user_id,
       u.name AS user_name,
       u.email,
       COALESCE(SUM(lp.points), 0)::int AS total_points
     FROM loyalty_points lp
     JOIN users u ON u.id = lp.user_id
     GROUP BY lp.user_id, u.name, u.email
     ORDER BY total_points DESC
     LIMIT $1`,
    [limit]
  )
  return res.rows || []
}
