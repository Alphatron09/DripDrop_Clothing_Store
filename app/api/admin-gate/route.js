import { NextResponse } from 'next/server'

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const key = searchParams.get('key') || ''
  const secret = process.env.ADMIN_GATE_SECRET

  if (!secret) {
    return new NextResponse('Not Found', { status: 404 })
  }

  if (!key || key !== secret) {
    return new NextResponse('Not Found', { status: 404 })
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || ''
  const redirectUrl = appUrl ? `${appUrl.replace(/\/$/, '')}/admin/login` : '/admin/login'

  const response = NextResponse.redirect(new URL(redirectUrl, request.url))
  response.cookies.set('admin_gate', secret, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: 60 * 60 * 24, // 24 hours
  })

  return response
}
