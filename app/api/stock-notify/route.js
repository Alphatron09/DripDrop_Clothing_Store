import { NextResponse } from 'next/server'
import { subscribeStockNotification } from '@/lib/data/stockNotifications'
import { ensureCommerceSchema } from '@/lib/db/commerceSchema'

export async function POST(request) {
  try {
    await ensureCommerceSchema()
    const body = await request.json().catch(() => null)
    const email = (body?.email || '').trim().toLowerCase()
    const productId = body?.productId
    const variantSize = body?.variantSize || null

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Valid email is required' }, { status: 400 })
    }
    if (!productId) {
      return NextResponse.json({ error: 'Product ID is required' }, { status: 400 })
    }

    const result = await subscribeStockNotification(email, productId, variantSize)
    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 500 })
    }

    return NextResponse.json({ success: true, message: 'You will be notified when this item is back in stock.' })
  } catch (err) {
    console.error('Stock notify error:', err)
    return NextResponse.json({ error: 'Failed to subscribe' }, { status: 500 })
  }
}
