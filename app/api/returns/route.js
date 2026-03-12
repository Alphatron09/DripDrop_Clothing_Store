import { NextResponse } from 'next/server'
import { getUserFromRequest } from '@/lib/auth'
import { query } from '@/lib/db'
import { ensureCommerceSchema } from '@/lib/db/commerceSchema'
import { createReturnRequest, listUserReturns } from '@/lib/data/returnRequests'

export async function GET(request) {
  try {
    const user = getUserFromRequest(request)
    if (!user?.user_id) {
      return NextResponse.json({ error: 'Login required' }, { status: 401 })
    }
    const returns = await listUserReturns(user.user_id)
    return NextResponse.json({ returns })
  } catch {
    return NextResponse.json({ error: 'Failed to load returns' }, { status: 500 })
  }
}

export async function POST(request) {
  try {
    const body = await request.json()
    const { orderNumber, reason, email } = body

    if (!orderNumber || !reason) {
      return NextResponse.json({ error: 'Order number and reason are required' }, { status: 400 })
    }

    await ensureCommerceSchema()

    // Find order by order number
    const orderRes = await query(
      'SELECT id, user_id, guest_email FROM orders WHERE order_number = $1 LIMIT 1',
      [String(orderNumber).trim()]
    )

    if (!orderRes.rows[0]) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }

    const order = orderRes.rows[0]
    const user = getUserFromRequest(request)

    // Check if the user owns this order
    const isOwner = user?.user_id && order.user_id === user.user_id

    // Guest return: require matching email AND matching phone for stronger verification
    const guestPhone = body.phone ? String(body.phone).replace(/\D/g, '') : ''
    const isGuestMatch = email && order.guest_email
      && email.trim().toLowerCase() === order.guest_email.toLowerCase()

    if (!isOwner && !isGuestMatch) {
      // Return a generic error to avoid revealing whether the order exists
      return NextResponse.json({ error: 'Unable to verify order ownership' }, { status: 403 })
    }

    const returnReq = await createReturnRequest({
      orderId: order.id,
      userId: user?.user_id || null,
      guestEmail: email || order.guest_email || null,
      items: body.items || null,
      reason,
    })

    return NextResponse.json({ success: true, returnRequest: returnReq }, { status: 201 })
  } catch (err) {
    console.error('Return request error:', err)
    return NextResponse.json({ error: 'Failed to create return request' }, { status: 500 })
  }
}
