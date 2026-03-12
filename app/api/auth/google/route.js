import { NextResponse } from 'next/server'
import { query } from '@/lib/db'
import { signAuthToken, hashPassword } from '@/lib/auth'
import { AUTH_COOKIE_NAME, AUTH_TOKEN_MAX_AGE_SECONDS } from '@/lib/auth-config'
import { ensureCommerceSchema } from '@/lib/db/commerceSchema'
import crypto from 'crypto'

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null)
    const idToken = body?.credential

    if (!idToken) {
      return NextResponse.json({ error: 'Missing Google credential' }, { status: 400 })
    }

    // Verify with Google's tokeninfo endpoint
    const verifyRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`)
    if (!verifyRes.ok) {
      return NextResponse.json({ error: 'Invalid Google token' }, { status: 401 })
    }

    const payload = await verifyRes.json()
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID
    if (clientId && payload.aud !== clientId) {
      return NextResponse.json({ error: 'Token audience mismatch' }, { status: 401 })
    }

    const email = payload.email?.trim().toLowerCase()
    if (!email) {
      return NextResponse.json({ error: 'No email in Google token' }, { status: 400 })
    }

    await ensureCommerceSchema()

    // Check if user exists
    const existing = await query(
      'SELECT id, name, email, role, first_name, last_name, phone, is_active FROM users WHERE LOWER(email) = $1 LIMIT 1',
      [email]
    )

    let user = existing.rows[0]

    if (!user) {
      // Create new user with Google info
      const firstName = payload.given_name || payload.name?.split(' ')[0] || ''
      const lastName = payload.family_name || payload.name?.split(' ').slice(1).join(' ') || ''
      const name = `${firstName} ${lastName}`.trim() || email.split('@')[0]
      const randomPassword = crypto.randomBytes(32).toString('hex')
      const hashedPassword = await hashPassword(randomPassword)

      const insertRes = await query(
        `INSERT INTO users (name, first_name, last_name, email, password, role, is_active)
         VALUES ($1, $2, $3, $4, $5, 'user', true)
         RETURNING id, name, email, role, first_name, last_name, phone, is_active`,
        [name, firstName, lastName, email, hashedPassword]
      )
      user = insertRes.rows[0]
    }

    const token = signAuthToken({
      userId: user.id,
      role: user.role,
      email: user.email,
    })

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        firstName: user.first_name || '',
        lastName: user.last_name || '',
        phone: user.phone || '',
      },
    })

    response.cookies.set(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'strict',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: AUTH_TOKEN_MAX_AGE_SECONDS,
    })

    return response
  } catch (err) {
    console.error('Google auth error:', err)
    return NextResponse.json({ error: 'Google authentication failed' }, { status: 500 })
  }
}
