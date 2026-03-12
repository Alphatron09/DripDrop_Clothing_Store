import { createClient } from 'redis'

let redisClient = null
let redisConnectPromise = null

const getRedisUrl = () => {
  const redisUrl = process.env.REDIS_URL || ''
  const redisPassword = process.env.REDIS_PASSWORD || ''
  if (!redisUrl) return null

  const normalized = redisUrl.startsWith('redis://') || redisUrl.startsWith('rediss://')
    ? redisUrl
    : `redis://${redisUrl}`

  const parsed = new URL(normalized)
  if (!parsed.password && redisPassword) {
    parsed.password = redisPassword
  }
  return parsed.toString()
}

export async function getRedisClient() {
  const redisUrl = getRedisUrl()
  if (!redisUrl) return null

  if (!redisClient) {
    redisClient = createClient({ url: redisUrl })
    redisClient.on('error', (err) => {
      console.error('Redis client error:', err?.message || err)
    })
  }

  if (redisClient.isOpen) return redisClient
  if (!redisConnectPromise) {
    redisConnectPromise = redisClient.connect().finally(() => {
      redisConnectPromise = null
    })
  }

  await redisConnectPromise
  return redisClient
}
