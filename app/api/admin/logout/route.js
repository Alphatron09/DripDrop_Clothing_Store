import { NextResponse } from 'next/server'
import { AUTH_COOKIE_NAME } from '@/lib/auth-config'

export async function POST() {
  const res = NextResponse.json({ success: true })
  const cookieOptions = {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
    expires: new Date(0),
  }
  res.cookies.set(AUTH_COOKIE_NAME, '', cookieOptions)
  // Remove legacy cookie as well.
  res.cookies.set('dd_admin', '', cookieOptions)
  return res
}
