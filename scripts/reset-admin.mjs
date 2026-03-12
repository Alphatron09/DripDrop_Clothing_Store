import { Pool } from 'pg'
import bcrypt from 'bcryptjs'
import fs from 'fs'
import path from 'path'

const loadEnvLocal = () => {
  const envPath = path.resolve(process.cwd(), '.env.local')
  if (!fs.existsSync(envPath)) return
  const content = fs.readFileSync(envPath, 'utf8')
  content.split(/\r?\n/).forEach(line => {
    if (!line || line.trim().startsWith('#')) return
    const idx = line.indexOf('=')
    if (idx === -1) return
    const key = line.slice(0, idx).trim()
    const value = line.slice(idx + 1).trim()
    if (!process.env[key]) {
      process.env[key] = value
    }
  })
}

loadEnvLocal()

const pool = new Pool({ connectionString: process.env.DATABASE_URL })

const run = async () => {
  const email = process.env.ADMIN_EMAIL
  const password = process.env.ADMIN_PASSWORD
  if (!email || !password) {
    console.error('Missing ADMIN_EMAIL or ADMIN_PASSWORD in env.')
    process.exitCode = 1
    return
  }
  const normalizedEmail = email.trim().toLowerCase()
  const hash = await bcrypt.hash(password, 10)

  const existing = await pool.query('SELECT id FROM users WHERE LOWER(email) = $1', [normalizedEmail])
  if (existing.rows.length) {
    await pool.query('UPDATE users SET email = $1, password = $2, role = $3 WHERE id = $4', [
      normalizedEmail,
      hash,
      'admin',
      existing.rows[0].id,
    ])
    console.log('Admin user updated.')
  } else {
    await pool.query('INSERT INTO users (email, password, role) VALUES ($1,$2,$3)', [
      normalizedEmail,
      hash,
      'admin',
    ])
    console.log('Admin user created.')
  }
}

run()
  .catch(err => {
    console.error('Reset failed', err)
    process.exitCode = 1
  })
  .finally(async () => {
    await pool.end()
  })
