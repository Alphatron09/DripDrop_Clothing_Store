import { query } from '@/lib/db'
import { hashPassword, verifyPassword } from '@/lib/auth'

const normalizeEmail = (value) => value?.trim().toLowerCase() || ''
const sanitizeUser = (row) => {
  if (!row?.id) return null
  return {
    id: row.id,
    name: row.name || '',
    email: row.email,
    role: row.role || 'user',
    firstName: row.first_name || '',
    lastName: row.last_name || '',
    phone: row.phone || '',
    isActive: row.is_active !== false,
  }
}

export class UserDataError extends Error {
  constructor(message, status = 400, code = 'USER_DATA_ERROR') {
    super(message)
    this.name = 'UserDataError'
    this.status = status
    this.code = code
  }
}

export async function authenticateUser(email, password) {
  if (!email || !password) return null

  const normalizedEmail = normalizeEmail(email)
  const res = await query(
    'SELECT id, name, email, password, role FROM users WHERE LOWER(email) = $1 LIMIT 1',
    [normalizedEmail]
  )
  const user = res.rows[0]
  if (!user?.password) return null

  const matches = await verifyPassword(password, user.password)
  if (!matches) return null

  return sanitizeUser(user)
}

export async function getUserProfileById(id) {
  if (!id) return null
  const res = await query(
    `SELECT id, name, email, role, first_name, last_name, phone, is_active
     FROM users
     WHERE id = $1
     LIMIT 1`,
    [id]
  )
  return sanitizeUser(res.rows[0])
}

export async function createUser({ firstName = '', lastName = '', email = '', password = '', phone = '' } = {}) {
  const normalizedEmail = normalizeEmail(email)
  const cleanFirstName = String(firstName || '').trim()
  const cleanLastName = String(lastName || '').trim()
  const cleanPhone = String(phone || '').trim()
  const cleanPassword = String(password || '')

  if (!cleanFirstName || !cleanLastName) {
    throw new UserDataError('First name and last name are required', 400, 'NAME_REQUIRED')
  }
  if (!normalizedEmail) {
    throw new UserDataError('Email is required', 400, 'EMAIL_REQUIRED')
  }
  if (cleanPassword.length < 8) {
    throw new UserDataError('Password must be at least 8 characters', 400, 'PASSWORD_TOO_SHORT')
  }

  const existing = await query('SELECT 1 FROM users WHERE LOWER(email) = $1 LIMIT 1', [normalizedEmail])
  if (existing.rows.length) {
    throw new UserDataError('An account with this email already exists', 409, 'EMAIL_TAKEN')
  }

  const hashedPassword = await hashPassword(cleanPassword)
  const name = `${cleanFirstName} ${cleanLastName}`.trim()
  const res = await query(
    `INSERT INTO users (name, first_name, last_name, email, phone, password, role, is_active)
     VALUES ($1, $2, $3, $4, $5, $6, 'user', true)
     RETURNING id, name, email, role, first_name, last_name, phone, is_active`,
    [name, cleanFirstName, cleanLastName, normalizedEmail, cleanPhone || null, hashedPassword]
  )

  return sanitizeUser(res.rows[0])
}
