import { NextResponse } from 'next/server'
import { query } from '@/lib/db'
import { ensureCommerceSchema } from '@/lib/db/commerceSchema'

export async function POST(request) {
  try {
    await ensureCommerceSchema()
    const { orderId, currency = 'INR' } = await request.json()
    if (!orderId) {
      return NextResponse.json({ error: 'orderId required' }, { status: 400 })
    }

    const orderRes = await query(
      `SELECT
        COALESCE(total, ROUND(total_amount * 100))::bigint AS total,
        COALESCE(NULLIF(payment_mode, ''), NULLIF(payment_method, ''), 'razorpay') AS payment_mode,
        COALESCE(cod_prepay_amount, 0)::bigint AS cod_prepay_amount
       FROM orders
       WHERE id = $1
       LIMIT 1`,
      [orderId]
    )
    const row = orderRes.rows[0]
    const fullAmountPaise = Number(row?.total || 0)
    const isCod = row?.payment_mode === 'cod'
    const codPrepayPaise = Number(row?.cod_prepay_amount || 0)

    // For COD orders, charge only the prepay amount via Razorpay
    const amountPaise = isCod ? codPrepayPaise : fullAmountPaise

    if (!Number.isFinite(amountPaise) || amountPaise <= 0) {
      return NextResponse.json({ error: 'Stored order total is invalid' }, { status: 400 })
    }
    const Razorpay = (await import('razorpay')).default
    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    })
    const order = await razorpay.orders.create({
      amount: amountPaise,
      currency,
      receipt: orderId,
    })
    await query('UPDATE orders SET razorpay_order_id = $1 WHERE id = $2', [order.id, orderId])
    return NextResponse.json({
      razorpayOrderId: order.id,
      amount: order.amount,
      currency: order.currency,
      isCod,
    })
  } catch (err) {
    console.error('Razorpay error:', err)
    return NextResponse.json({ error: 'Payment initiation failed' }, { status: 500 })
  }
}
