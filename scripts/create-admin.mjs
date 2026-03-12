import fs from 'fs'
import path from 'path'
import bcrypt from 'bcryptjs'
import { Pool } from 'pg'

const loadEnvLocal = () => {
  const envPath = path.resolve(process.cwd(), '.env.local')
  if (!fs.existsSync(envPath)) return

  const content = fs.readFileSync(envPath, 'utf8')
  content.split(/\r?\n/).forEach((line) => {
    if (!line || line.trim().startsWith('#')) return
    const idx = line.indexOf('=')
    if (idx === -1) return
    const key = line.slice(0, idx).trim()
    const value = line.slice(idx + 1).trim()
    if (!process.env[key]) process.env[key] = value
  })
}

const parseArg = (name) => {
  const index = process.argv.indexOf(`--${name}`)
  if (index === -1) return ''
  return process.argv[index + 1] || ''
}

loadEnvLocal()

const email = (parseArg('email') || process.env.ADMIN_EMAIL || '').trim().toLowerCase()
const password = parseArg('password') || process.env.ADMIN_PASSWORD || ''
const name = (parseArg('name') || process.env.ADMIN_NAME || 'Admin User').trim()

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is required')
  process.exit(1)
}

if (!email || !password) {
  console.error('Usage: node scripts/create-admin.mjs --email <email> --password <password> [--name \"Admin Name\"]')
  process.exit(1)
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL })

const run = async () => {
  // bcrypt with 10 rounds as required by auth policy.
  const passwordHash = await bcrypt.hash(password, 10)

  const result = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, 'admin')
     ON CONFLICT (email) DO UPDATE
       SET name = EXCLUDED.name,
           password = EXCLUDED.password,
           role = 'admin'
     RETURNING id, name, email, role, created_at`,
    [name, email, passwordHash]
  )

  const admin = result.rows[0]
  console.log('Admin ready:')
  console.log({
    id: admin.id,
    name: admin.name,
    email: admin.email,
    role: admin.role,
    created_at: admin.created_at,
  })
}

run()
  .catch((err) => {
    console.error('Failed to create admin:', err)
    process.exitCode = 1
  })
  .finally(async () => {
    await pool.end()
  })

