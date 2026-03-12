import { query } from '@/lib/db'

const hasDb = () => Boolean(process.env.DATABASE_URL)

export async function listReviews(productId) {
  if (!hasDb()) return []
  try {
    const res = await query(
      `SELECT id, product_id, user_id, rating, title, body, reviewer_name, is_verified, created_at
       FROM reviews
       WHERE product_id = $1 AND is_approved = true
       ORDER BY created_at DESC
       LIMIT 50`,
      [productId]
    )
    return res.rows
  } catch (err) {
    console.error('listReviews error:', err)
    return []
  }
}

export async function createReview({ productId, userId, orderId, rating, title, body, reviewerName }) {
  if (!hasDb()) return { success: false, error: 'Database not available' }
  try {
    // Check for existing review from this user on this product
    if (userId) {
      const existing = await query(
        `SELECT id FROM reviews WHERE product_id = $1 AND user_id = $2 LIMIT 1`,
        [productId, userId]
      )
      if (existing.rows.length > 0) {
        return { success: false, error: 'You have already reviewed this product' }
      }
    }

    // Check if verified purchase
    let isVerified = false
    if (userId) {
      const orderCheck = await query(
        `SELECT o.id FROM orders o
         JOIN order_items oi ON oi.order_id = o.id
         WHERE o.user_id = $1 AND oi.product_id = $2
         AND COALESCE(o.order_status, o.status) = 'delivered'
         LIMIT 1`,
        [userId, productId]
      )
      isVerified = orderCheck.rows.length > 0
    }

    const res = await query(
      `INSERT INTO reviews (product_id, user_id, order_id, rating, title, body, reviewer_name, is_verified)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id`,
      [productId, userId || null, orderId || null, rating, title || '', body || '', reviewerName || 'Anonymous', isVerified]
    )

    return { success: true, id: res.rows[0]?.id }
  } catch (err) {
    console.error('createReview error:', err)
    return { success: false, error: 'Failed to submit review' }
  }
}

export async function getAverageRating(productId) {
  if (!hasDb()) return { average: 0, count: 0 }
  try {
    const res = await query(
      `SELECT ROUND(AVG(rating)::numeric, 1)::float AS average, COUNT(*)::int AS count
       FROM reviews
       WHERE product_id = $1 AND is_approved = true`,
      [productId]
    )
    return {
      average: res.rows[0]?.average || 0,
      count: res.rows[0]?.count || 0,
    }
  } catch {
    return { average: 0, count: 0 }
  }
}
