import { NextResponse } from 'next/server'
import { query } from '@/lib/db'
import { getUserFromRequest } from '@/lib/auth'
import { ensureCommerceSchema } from '@/lib/db/commerceSchema'
import { createOrderWithStockLock, OrderServiceError } from '@/lib/services/orderService'

export async function POST(request) {
  try {
    const body = await request.json()
    const authUser = getUserFromRequest(request)
    const { items, address, shipping, coupon, paymentMode } = body

    if (!Array.isArray(items) || items.length === 0 || !address) {
      return NextResponse.json({ error: 'Invalid order data' }, { status: 400 })
    }

    const created = await createOrderWithStockLock({
      userId: authUser?.user_id || null,
      items,
      address,
      shipping,
      coupon,
      paymentMethod: paymentMode === 'cod' ? 'cod' : 'razorpay',
    })

    return NextResponse.json(
      {
        success: true,
        orderId: created.orderId,
        orderNumber: created.orderNumber,
        total: created.totalAmount,
        paymentMethod: created.paymentMethod,
        codPrepayAmount: created.codPrepayAmount || 0,
      },
      { status: 201 }
    )
  } catch (err) {
    if (err instanceof OrderServiceError) {
      return NextResponse.json(
        { error: err.message, code: err.code, details: err.details || undefined },
        { status: err.status }
      )
    }
    console.error('Order error:', err)
    return NextResponse.json({ error: 'Failed to create order' }, { status: 500 })
  }
}

export async function GET(request) {
  await ensureCommerceSchema()
  const { searchParams } = new URL(request.url)
  const authUser = getUserFromRequest(request)
  const orderId = searchParams.get('id')
  const orderNumber = searchParams.get('orderNumber')?.trim()
  const email = searchParams.get('email')?.trim().toLowerCase()
  const phoneRaw = searchParams.get('phone')?.trim() || ''
  const phoneDigits = phoneRaw.replace(/\D/g, '')

  if (orderId) {
    const conditions = ['id = $1']
    const values = [orderId]

    if (authUser?.user_id || authUser?.email) {
      const userConditions = []
      if (authUser.user_id) {
        values.push(authUser.user_id)
        userConditions.push(`user_id = $${values.length}`)
      }
      if (authUser.email) {
        values.push(authUser.email.toLowerCase())
        userConditions.push(`LOWER(COALESCE(guest_email, '')) = $${values.length}`)
      }
      conditions.push(`(${userConditions.join(' OR ')})`)
    } else if (orderNumber) {
      values.push(orderNumber)
      conditions.push(`order_number = $${values.length}`)
    } else {
      return NextResponse.json({ error: 'Order access requires login or a matching order number' }, { status: 401 })
    }

    const orderRes = await query(
      `SELECT *
       FROM orders
       WHERE ${conditions.join(' AND ')}
       LIMIT 1`,
      values
    )
    if (!orderRes.rows.length) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }
    const itemsRes = await query(
      `SELECT
          id,
          order_id,
          product_variant_id,
          product_id,
          COALESCE(variant_id, product_variant_id) AS variant_id,
          product_name,
          brand_name,
          size,
          color,
          image_url,
          quantity,
          COALESCE(unit_price, ROUND(price_at_purchase * 100))::int AS unit_price,
          total_price,
          price_at_purchase
       FROM order_items
       WHERE order_id = $1`,
      [orderId]
    )
    return NextResponse.json({ order: { ...orderRes.rows[0], items: itemsRes.rows } })
  }

  if (authUser?.user_id || authUser?.email) {
    const filters = []
    const values = []

    if (authUser.user_id) {
      values.push(authUser.user_id)
      filters.push(`o.user_id = $${values.length}`)
    }
    if (authUser.email) {
      values.push(authUser.email.toLowerCase())
      filters.push(`LOWER(COALESCE(o.guest_email, '')) = $${values.length}`)
    }

    const where = filters.join(' OR ')
    const res = await query(
      `SELECT
          o.id, o.order_number,
          COALESCE(o.status, o.order_status) AS status,
          o.order_status,
          o.payment_status,
          COALESCE(o.total, ROUND(o.total_amount * 100))::bigint AS total,
          o.total_amount,
          o.created_at,
          o.guest_email, o.guest_phone,
          COALESCE(
            json_agg(
              jsonb_build_object(
                'id', oi.id,
                'product_variant_id', oi.product_variant_id,
                'product_name', oi.product_name,
                'brand_name', oi.brand_name,
                'size', oi.size,
                'color', oi.color,
                'image_url', oi.image_url,
                'quantity', oi.quantity,
                'unit_price', COALESCE(oi.unit_price, ROUND(oi.price_at_purchase * 100)),
                'total_price', oi.total_price,
                'price_at_purchase', oi.price_at_purchase
              )
            ) FILTER (WHERE oi.id IS NOT NULL),
            '[]'::json
          ) AS items
       FROM orders o
       LEFT JOIN order_items oi ON oi.order_id = o.id
       WHERE ${where}
       GROUP BY o.id
       ORDER BY o.created_at DESC
       LIMIT 100`,
      values
    )
    return NextResponse.json({ orders: res.rows, mode: 'account' })
  }

  if (orderNumber && (email || phoneDigits)) {
    const filters = []
    const values = [orderNumber]
    filters.push('o.order_number = $1')
    if (email) {
      values.push(email)
      filters.push(`LOWER(o.guest_email) = $${values.length}`)
    }
    if (phoneDigits) {
      values.push(phoneDigits)
      filters.push(`REGEXP_REPLACE(COALESCE(o.guest_phone, ''), '[^0-9]', '', 'g') = $${values.length}`)
    }
    const where = `${filters[0]} AND (${filters.slice(1).join(' OR ')})`

    const res = await query(
      `SELECT
          o.id, o.order_number,
          COALESCE(o.status, o.order_status) AS status,
          o.order_status,
          o.payment_status,
          COALESCE(o.total, ROUND(o.total_amount * 100))::bigint AS total,
          o.total_amount,
          o.created_at,
          o.guest_email, o.guest_phone,
          COALESCE(
            json_agg(
              jsonb_build_object(
                'id', oi.id,
                'product_variant_id', oi.product_variant_id,
                'product_name', oi.product_name,
                'brand_name', oi.brand_name,
                'size', oi.size,
                'color', oi.color,
                'image_url', oi.image_url,
                'quantity', oi.quantity,
                'unit_price', COALESCE(oi.unit_price, ROUND(oi.price_at_purchase * 100)),
                'total_price', oi.total_price,
                'price_at_purchase', oi.price_at_purchase
              )
            ) FILTER (WHERE oi.id IS NOT NULL),
            '[]'::json
          ) AS items
       FROM orders o
       LEFT JOIN order_items oi ON oi.order_id = o.id
       WHERE ${where}
       GROUP BY o.id
       ORDER BY o.created_at DESC
       LIMIT 20`,
      values
    )
    return NextResponse.json({ orders: res.rows })
  }

  return NextResponse.json({ error: 'Login to view your orders, or use order number with email/phone.' }, { status: 400 })
}
