import { NextResponse } from 'next/server'
import { authenticateUser } from '@/lib/data/users'
import { signAuthToken } from '@/lib/auth'
import { AUTH_COOKIE_NAME, AUTH_TOKEN_MAX_AGE_SECONDS } from '@/lib/auth-config'
import { clearLoginAttempts, consumeLoginAttempt } from '@/lib/rate-limit'

const readClientIp = (request) => {
  const xForwardedFor = request.headers.get('x-forwarded-for')
  if (xForwardedFor) return xForwardedFor.split(',')[0]?.trim() || 'unknown'

  const xRealIp = request.headers.get('x-real-ip')
  if (xRealIp) return xRealIp.trim()

  return 'unknown'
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

    const user = await authenticateUser(email, password)
    if (!user) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 })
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
      },
    })

    response.cookies.set(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'strict',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: AUTH_TOKEN_MAX_AGE_SECONDS,
    })

    await clearLoginAttempts(ip)

    return response
  } catch (error) {
    console.error('Login failed:', error)
    return NextResponse.json({ error: 'Login failed' }, { status: 500 })
  }
}

