import { NextResponse } from 'next/server'
import { AUTH_COOKIE_NAME } from '@/lib/auth-config'
import { verifyJwtHS256Edge } from '@/lib/auth-edge'

function timingSafeCompare(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false
  const encoder = new TextEncoder()
  const bufA = encoder.encode(a)
  const bufB = encoder.encode(b)
  if (bufA.byteLength !== bufB.byteLength) return false
  const ua = new Uint8Array(bufA)
  const ub = new Uint8Array(bufB)
  let diff = 0
  for (let i = 0; i < ua.length; i++) diff |= ua[i] ^ ub[i]
  return diff === 0
}

const ADMIN_LOGIN_PATH = '/admin/login'
const PUBLIC_ADMIN_API_PATHS = new Set([
  '/api/admin/login',
  '/api/admin/logout',
])

const CSRF_PROTECTED_PREFIXES = [
  '/api/admin/',
  '/api/orders',
  '/api/payment/',
  '/api/auth/',
  '/api/coupons/',
  '/api/stock-notify',
  '/api/reviews',
  '/api/newsletter',
  '/api/addresses',
  '/api/returns',
  '/api/loyalty',
  '/api/pincode',
]

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

function validateCsrf(request) {
  if (SAFE_METHODS.has(request.method)) return true

  const origin = request.headers.get('origin') || ''
  const referer = request.headers.get('referer') || ''

  // Reject requests missing both origin and referer to prevent CSRF bypass
  if (!origin && !referer) return false

  const requestHost = new URL(request.url).host
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || ''
  const allowedHosts = new Set([requestHost])
  if (appUrl) {
    try { allowedHosts.add(new URL(appUrl).host) } catch {}
  }

  if (origin) {
    try { return allowedHosts.has(new URL(origin).host) } catch { return false }
  }
  if (referer) {
    try { return allowedHosts.has(new URL(referer).host) } catch { return false }
  }
  return false
}

const buildUnauthorizedResponse = (request) => {
  const path = request.nextUrl.pathname

  if (path.startsWith('/api/admin/')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const loginUrl = new URL(ADMIN_LOGIN_PATH, request.url)
  const nextPath = `${request.nextUrl.pathname}${request.nextUrl.search || ''}`
  loginUrl.searchParams.set('next', nextPath)
  return NextResponse.redirect(loginUrl)
}

function build404Response() {
  return new NextResponse('Not Found', {
    status: 404,
    headers: { 'Content-Type': 'text/plain' },
  })
}

export async function middleware(request) {
  const path = request.nextUrl.pathname

  // CSRF protection for mutating API requests
  const needsCsrf = !SAFE_METHODS.has(request.method) &&
    CSRF_PROTECTED_PREFIXES.some((prefix) => path.startsWith(prefix))
  if (needsCsrf && !validateCsrf(request)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  // Admin routes: require gate cookie first
  if (path.startsWith('/admin') || path.startsWith('/api/admin')) {
    // Skip gate check for admin-gate endpoint itself
    if (path === '/api/admin-gate') {
      return NextResponse.next()
    }

    const gateSecret = process.env.ADMIN_GATE_SECRET
    if (gateSecret) {
      const gateCookie = request.cookies.get('admin_gate')?.value
      if (!gateCookie || !timingSafeCompare(gateCookie, gateSecret)) {
        // Return 404 to hide admin panel existence
        if (path.startsWith('/api/admin/')) {
          return NextResponse.json({ error: 'Not Found' }, { status: 404 })
        }
        return build404Response()
      }
    }

    // Allow login page and public admin API paths without JWT
    if (path === ADMIN_LOGIN_PATH || PUBLIC_ADMIN_API_PATHS.has(path)) {
      return NextResponse.next()
    }

    // JWT admin auth check
    const token = request.cookies.get(AUTH_COOKIE_NAME)?.value
    if (!token) {
      return buildUnauthorizedResponse(request)
    }

    const secret = process.env.JWT_SECRET
    if (!secret) {
      return buildUnauthorizedResponse(request)
    }

    const payload = await verifyJwtHS256Edge(token, secret)
    if (!payload || payload.role !== 'admin') {
      return buildUnauthorizedResponse(request)
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/api/admin/:path*',
    '/api/admin-gate',
    '/api/orders/:path*',
    '/api/payment/:path*',
    '/api/auth/:path*',
    '/api/coupons/:path*',
    '/api/stock-notify/:path*',
    '/api/reviews/:path*',
    '/api/newsletter/:path*',
    '/api/addresses/:path*',
    '/api/pincode/:path*',
    '/api/returns/:path*',
    '/api/loyalty/:path*',
  ],
}
