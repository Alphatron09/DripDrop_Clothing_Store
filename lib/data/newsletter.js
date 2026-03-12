import { query } from '@/lib/db'

const hasDb = () => Boolean(process.env.DATABASE_URL)

export async function subscribeNewsletter(email) {
  if (!hasDb()) return { success: true }
  try {
    await query(
      `INSERT INTO newsletter_subscribers (email)
       VALUES ($1)
       ON CONFLICT (email) DO UPDATE SET is_active = true`,
      [email.toLowerCase().trim()]
    )
    return { success: true }
  } catch (err) {
    console.error('Newsletter subscribe error:', err)
    return { success: false, error: 'Failed to subscribe' }
  }
}

export async function getSubscriberCount() {
  if (!hasDb()) return 0
  try {
    const res = await query(
      `SELECT COUNT(*)::int AS count FROM newsletter_subscribers WHERE is_active = true`
    )
    return res.rows[0]?.count || 0
  } catch {
    return 0
  }
}
