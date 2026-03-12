import { NextResponse } from 'next/server'
import { query } from '@/lib/db'
import { hashPassword } from '@/lib/auth'
import { ensureCommerceSchema } from '@/lib/db/commerceSchema'

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null)
    const { token, password } = body || {}

    if (!token || !password) {
      return NextResponse.json({ error: 'Token and password are required' }, { status: 400 })
    }

    if (password.length < 8) {
      return NextResponse.json({ error: 'Password must be at least 8 characters' }, { status: 400 })
    }

    await ensureCommerceSchema()

    // Find valid token
    const tokenRes = await query(
      `SELECT id, user_id FROM password_reset_tokens
       WHERE token = $1 AND used = false AND expires_at > NOW()
       LIMIT 1`,
      [token]
    )

    if (!tokenRes.rows[0]) {
      return NextResponse.json({ error: 'Invalid or expired reset link. Please request a new one.' }, { status: 400 })
    }

    const { id: tokenId, user_id: userId } = tokenRes.rows[0]
    const hashedPassword = await hashPassword(password)

    // Update password
    await query('UPDATE users SET password = $1 WHERE id = $2', [hashedPassword, userId])

    // Mark token as used
    await query('UPDATE password_reset_tokens SET used = true WHERE id = $1', [tokenId])

    return NextResponse.json({ success: true, message: 'Password has been reset. You can now sign in.' })
  } catch (err) {
    console.error('Reset password error:', err)
    return NextResponse.json({ error: 'Failed to reset password' }, { status: 500 })
  }
}
