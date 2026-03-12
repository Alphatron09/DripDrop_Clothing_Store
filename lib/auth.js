import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { AUTH_COOKIE_NAME } from '@/lib/auth-config'
import { getRedisClient } from '@/lib/redis'

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET
  if (!secret) {
    throw new Error('JWT_SECRET is not configured')
  }
  return secret
}

export async function hashPassword(password) {
  return bcrypt.hash(password, 10)
}

export async function verifyPassword(password, hashed) {
  if (!hashed) return false
  return bcrypt.compare(password, hashed)
}

export function signAuthToken({ userId, role, email }) {
  return jwt.sign(
    {
      user_id: userId,
      role,
      email,
    },
    getJwtSecret(),
    { expiresIn: role === 'admin' ? '2h' : '7d' }
  )
}

export function verifyAuthToken(token) {
  return jwt.verify(token, getJwtSecret())
}

export async function isTokenDenied(token) {
  try {
    const client = await getRedisClient()
    if (!client) return false
    const denied = await client.get(`auth:deny:${token}`)
    return denied === '1'
  } catch {
    return false
  }
}

export function getUserFromRequest(request) {
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value
  if (!token) return null
  try {
    const payload = verifyAuthToken(token)
    return {
      user_id: payload.user_id || payload.sub,
      email: payload.email,
      role: payload.role,
      _token: token,
    }
  } catch {
    return null
  }
}

export function getAdminFromRequest(request) {
  const user = getUserFromRequest(request)
  if (!user || user.role !== 'admin') return null
  return user
}

// Backward-compatible aliases for older imports.
export const signAdminToken = signAuthToken
export const verifyAdminToken = verifyAuthToken
