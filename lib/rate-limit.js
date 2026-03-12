import { getRedisClient } from '@/lib/redis'

const LOGIN_LIMIT = 5
const LOGIN_WINDOW_SECONDS = 15 * 60

const loginAttemptsKey = (ip) => `auth:login:attempts:${ip || 'unknown'}`
const memoryAttempts = new Map()

const consumeWithMemory = (ip) => {
  const key = loginAttemptsKey(ip)
  const now = Date.now()
  const existing = memoryAttempts.get(key)

  if (!existing || existing.expiresAt <= now) {
    const created = {
      count: 1,
      expiresAt: now + LOGIN_WINDOW_SECONDS * 1000,
    }
    memoryAttempts.set(key, created)
    return {
      limit: LOGIN_LIMIT,
      count: created.count,
      allowed: true,
      remaining: LOGIN_LIMIT - created.count,
      retryAfterSeconds: LOGIN_WINDOW_SECONDS,
    }
  }

  existing.count += 1
  const retryAfterSeconds = Math.max(1, Math.ceil((existing.expiresAt - now) / 1000))
  return {
    limit: LOGIN_LIMIT,
    count: existing.count,
    allowed: existing.count <= LOGIN_LIMIT,
    remaining: Math.max(0, LOGIN_LIMIT - existing.count),
    retryAfterSeconds,
  }
}

export async function consumeLoginAttempt(ip) {
  try {
    const client = await getRedisClient()
    if (!client) {
      console.warn('[rate-limit] Redis unavailable, using in-memory fallback (not safe for multi-instance)')
      return consumeWithMemory(ip)
    }

    const key = loginAttemptsKey(ip)
    const tx = client.multi()
    tx.incr(key)
    tx.ttl(key)
    let result = await tx.exec()

    const count = Number(result?.[0] || 0)
    let ttl = Number(result?.[1] || -1)

    if (ttl < 0) {
      await client.expire(key, LOGIN_WINDOW_SECONDS)
      ttl = LOGIN_WINDOW_SECONDS
    }

    return {
      limit: LOGIN_LIMIT,
      count,
      allowed: count <= LOGIN_LIMIT,
      remaining: Math.max(0, LOGIN_LIMIT - count),
      retryAfterSeconds: Math.max(1, ttl),
    }
  } catch {
    return consumeWithMemory(ip)
  }
}

export async function clearLoginAttempts(ip) {
  const key = loginAttemptsKey(ip)
  memoryAttempts.delete(key)

  try {
    const client = await getRedisClient()
    if (!client) return
    await client.del(key)
  } catch {
    // No-op: memory fallback is already cleared above.
  }
}
