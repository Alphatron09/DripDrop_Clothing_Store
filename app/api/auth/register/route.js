import { NextResponse } from 'next/server'
import { createUser, UserDataError } from '@/lib/data/users'
import { signAuthToken } from '@/lib/auth'
import { AUTH_COOKIE_NAME, AUTH_TOKEN_MAX_AGE_SECONDS } from '@/lib/auth-config'

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null)
    const user = await createUser({
      firstName: body?.firstName,
      lastName: body?.lastName,
      email: body?.email,
      password: body?.password,
      phone: body?.phone,
    })

    const token = signAuthToken({
      userId: user.id,
      role: user.role,
      email: user.email,
    })

    const response = NextResponse.json({ success: true, user }, { status: 201 })
    response.cookies.set(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'strict',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: AUTH_TOKEN_MAX_AGE_SECONDS,
    })
    return response
  } catch (error) {
    if (error instanceof UserDataError) {
      // Use generic message for EMAIL_TAKEN to prevent user enumeration
      if (error.code === 'EMAIL_TAKEN') {
        return NextResponse.json({ error: 'Registration failed. Please try again or log in.' }, { status: 400 })
      }
      return NextResponse.json({ error: error.message, code: error.code }, { status: error.status })
    }
    console.error('Registration failed:', error)
    return NextResponse.json({ error: 'Registration failed' }, { status: 500 })
  }
}
