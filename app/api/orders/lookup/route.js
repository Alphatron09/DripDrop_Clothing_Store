import { NextResponse } from 'next/server'
import { query } from '@/lib/db'
import { ensureCommerceSchema } from '@/lib/db/commerceSchema'

export async function POST(request) {
  try {
    await ensureCommerceSchema()
    const body = await request.json().catch(() => null)
    const orderNumber = (body?.orderNumber || '').trim()
    const email = (body?.email || '').trim().toLowerCase()
    const phoneRaw = (body?.phone || '').trim()
    const phoneDigits = phoneRaw.replace(/\D/g, '')

    if (!orderNumber) {
      return NextResponse.json({ error: 'Order number is required' }, { status: 400 })
    }
    if (!email && !phoneDigits) {
      return NextResponse.json({ error: 'Email or phone is required' }, { status: 400 })
    }

    const filters = ['o.order_number = $1']
    const values = [orderNumber]

    if (email) {
      values.push(email)
      filters.push(`LOWER(o.guest_email) = $${values.length}`)
    }
    if (phoneDigits) {
      values.push(`%${phoneDigits}`)
      filters.push(`REGEXP_REPLACE(COALESCE(o.guest_phone, ''), '[^0-9]', '', 'g') LIKE $${values.length}`)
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
  } catch (err) {
    console.error('Order lookup error:', err)
    return NextResponse.json({ error: 'Failed to look up order' }, { status: 500 })
  }
}
