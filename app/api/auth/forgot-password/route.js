import { NextResponse } from 'next/server'
import { query } from '@/lib/db'
import { ensureCommerceSchema } from '@/lib/db/commerceSchema'
import crypto from 'crypto'
import nodemailer from 'nodemailer'

const createTransport = () => {
  const host = process.env.SMTP_HOST
  const port = Number(process.env.SMTP_PORT || 587)
  const user = process.env.SMTP_USER
  const pass = process.env.SMTP_PASS
  if (!host || !user || !pass) return null
  return nodemailer.createTransport({
    host, port,
    secure: String(process.env.SMTP_SECURE || '').toLowerCase() === 'true' || port === 465,
    auth: { user, pass },
  })
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null)
    const email = body?.email?.trim().toLowerCase()

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 })
    }

    await ensureCommerceSchema()

    // Find user by email
    const userRes = await query(
      'SELECT id, name FROM users WHERE LOWER(email) = $1 LIMIT 1',
      [email]
    )

    // Always return success to prevent email enumeration
    if (!userRes.rows[0]) {
      return NextResponse.json({ success: true, message: 'If that email exists, a reset link has been sent.' })
    }

    const user = userRes.rows[0]
    const token = crypto.randomBytes(32).toString('hex')
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000) // 1 hour

    // Invalidate previous tokens
    await query('UPDATE password_reset_tokens SET used = true WHERE user_id = $1 AND used = false', [user.id])

    // Insert new token
    await query(
      'INSERT INTO password_reset_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)',
      [user.id, token, expiresAt]
    )

    // Send email
    const transport = createTransport()
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
    const resetUrl = `${appUrl}/account?reset=${token}`

    if (transport) {
      const from = process.env.SMTP_FROM || process.env.SMTP_USER
      await transport.sendMail({
        to: email,
        from,
        subject: 'Reset your Drip Drop password',
        html: `
          <div style="font-family:'Inter',Arial,sans-serif;max-width:600px;margin:0 auto;color:#111">
            <div style="padding:32px 24px;background:#111;text-align:center">
              <h1 style="color:#fff;font-size:20px;font-weight:700;margin:0;letter-spacing:0.05em">DRIP DROP</h1>
            </div>
            <div style="padding:32px 24px">
              <h2 style="font-size:22px;font-weight:700;margin:0 0 12px">Password Reset</h2>
              <p style="font-size:14px;color:#555">Hi ${user.name || 'there'},</p>
              <p style="font-size:14px;color:#333">You requested a password reset. Click the button below to set a new password. This link expires in 1 hour.</p>
              <a href="${resetUrl}" style="display:inline-block;margin:24px 0;padding:14px 32px;background:#111;color:#fff;text-decoration:none;font-weight:600;font-size:14px">Reset Password</a>
              <p style="font-size:13px;color:#888">If you didn't request this, you can safely ignore this email.</p>
            </div>
          </div>
        `,
      })
    }

    return NextResponse.json({ success: true, message: 'If that email exists, a reset link has been sent.' })
  } catch (err) {
    console.error('Forgot password error:', err)
    return NextResponse.json({ error: 'Failed to process request' }, { status: 500 })
  }
}
