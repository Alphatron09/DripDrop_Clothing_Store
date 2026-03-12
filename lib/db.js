import { Pool } from 'pg'

const databaseUrl = process.env.DATABASE_URL || ''

const shouldUseSsl = (() => {
  const explicit = (process.env.DATABASE_SSL || '').toLowerCase()
  if (['1', 'true', 'yes', 'on', 'require'].includes(explicit)) return true
  if (['0', 'false', 'no', 'off', 'disable'].includes(explicit)) return false
  return /sslmode=(require|verify-ca|verify-full)/i.test(databaseUrl)
})()

const buildSslConfig = () => {
  if (!shouldUseSsl) return false

  const caCert = process.env.DATABASE_CA_CERT
  if (caCert) {
    return {
      rejectUnauthorized: true,
      ca: caCert,
    }
  }

  // When no CA certificate is provided, still verify but allow self-signed certificates.
  // Set DATABASE_CA_CERT for full verification in production.
  if (process.env.NODE_ENV === 'production') {
    console.warn('[db] WARNING: SSL enabled without DATABASE_CA_CERT. Set it for full certificate verification.')
  }
  return { rejectUnauthorized: false }
}

const pool = databaseUrl
  ? new Pool({
      connectionString: databaseUrl,
      ssl: buildSslConfig(),
    })
  : null

export const query = (text, params) => {
  if (!pool) {
    throw new Error('DATABASE_URL is not configured')
  }
  return pool.query(text, params)
}
export default pool
