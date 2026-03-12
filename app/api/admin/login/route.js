import { NextResponse } from 'next/server'
import crypto from 'crypto'
import { authenticateAdmin } from '@/lib/data/admin'
import { signAuthToken, verifyPassword } from '@/lib/auth'
import { AUTH_COOKIE_NAME, AUTH_TOKEN_MAX_AGE_SECONDS } from '@/lib/auth-config'
import { clearLoginAttempts, consumeLoginAttempt } from '@/lib/rate-limit'

const readClientIp = (request) => {
  const xForwardedFor = request.headers.get('x-forwarded-for')
  if (xForwardedFor) return xForwardedFor.split(',')[0]?.trim() || 'unknown'

  const xRealIp = request.headers.get('x-real-ip')
  if (xRealIp) return xRealIp.trim()

  return 'unknown'
}

const authenticateFromEnv = async (email, password) => {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase() || ''
  const adminPasswordHash = process.env.ADMIN_PASSWORD_HASH || ''
  const adminPasswordPlain = process.env.ADMIN_PASSWORD || ''
  if (!adminEmail) return null

  const normalizedEmail = email?.trim().toLowerCase() || ''
  if (normalizedEmail !== adminEmail) return null

  // Prefer hashed password; fall back to plaintext only if hash is not set
  if (adminPasswordHash) {
    const match = await verifyPassword(password, adminPasswordHash)
    if (!match) return null
  } else if (adminPasswordPlain) {
    // Constant-time comparison for plaintext fallback
    const a = Buffer.from(password || '')
    const b = Buffer.from(adminPasswordPlain)
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null
  } else {
    return null
  }

  return {
    id: 'env-admin',
    email: adminEmail,
    role: 'admin',
  }
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null)
    const email = body?.email?.trim()
    const password = body?.password

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 })
    }

    const ip = readClientIp(request)
    const rate = await consumeLoginAttempt(ip)

    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Too many login attempts. Please try again later.' },
        {
          status: 429,
          headers: {
            'Retry-After': String(rate.retryAfterSeconds),
          },
        }
      )
    }

    let admin = null
    let dbAuthFailed = false
    try {
      admin = await authenticateAdmin(email, password)
    } catch (dbError) {
      dbAuthFailed = true
      console.error('Admin DB authentication failed, trying env fallback:', dbError)
    }

    if (!admin) {
      admin = await authenticateFromEnv(email, password)
    }

    if (!admin) {
      if (dbAuthFailed) {
        return NextResponse.json(
          { error: 'Unable to authenticate with database. Use ADMIN_EMAIL/ADMIN_PASSWORD or fix DATABASE_URL.' },
          { status: 503 }
        )
      }
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 })
    }

    const token = signAuthToken({
      userId: admin.id,
      role: admin.role,
      email: admin.email,
    })

    const res = NextResponse.json({
      success: true,
      admin: {
        email: admin.email,
        role: admin.role,
      },
    })
    res.cookies.set(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'strict',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: AUTH_TOKEN_MAX_AGE_SECONDS,
    })

    await clearLoginAttempts(ip)

    return res
  } catch (err) {
    console.error('Admin login error', err)
    return NextResponse.json({ error: 'Login failed' }, { status: 500 })
  }
}
