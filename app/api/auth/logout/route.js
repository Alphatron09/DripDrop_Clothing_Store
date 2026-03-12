import { NextResponse } from 'next/server'
import { AUTH_COOKIE_NAME } from '@/lib/auth-config'
import { getRedisClient } from '@/lib/redis'
import { verifyAuthToken } from '@/lib/auth'

export async function POST(request) {
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value

  // Attempt to denylist the token so it can't be reused
  if (token) {
    try {
      const payload = verifyAuthToken(token)
      const client = await getRedisClient()
      if (client && payload?.exp) {
        const ttl = Math.max(0, payload.exp - Math.floor(Date.now() / 1000))
        if (ttl > 0) {
          await client.set(`auth:deny:${token}`, '1', { EX: ttl })
        }
      }
    } catch {
      // Token already expired or invalid — no need to denylist
    }
  }

  const response = NextResponse.json({ success: true })
  const cookieOptions = {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
    expires: new Date(0),
  }
  response.cookies.set(AUTH_COOKIE_NAME, '', cookieOptions)
  return response
}
