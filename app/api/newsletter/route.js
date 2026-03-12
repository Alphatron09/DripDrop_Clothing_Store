import { NextResponse } from 'next/server'
import { subscribeNewsletter } from '@/lib/data/newsletter'
import { ensureCommerceSchema } from '@/lib/db/commerceSchema'

export async function POST(request) {
  try {
    await ensureCommerceSchema()
    const body = await request.json().catch(() => null)
    const email = (body?.email || '').trim().toLowerCase()

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address' }, { status: 400 })
    }

    const result = await subscribeNewsletter(email)
    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 500 })
    }

    return NextResponse.json({ success: true, message: 'Thank you for subscribing!' })
  } catch (err) {
    console.error('Newsletter error:', err)
    return NextResponse.json({ error: 'Failed to subscribe' }, { status: 500 })
  }
}
