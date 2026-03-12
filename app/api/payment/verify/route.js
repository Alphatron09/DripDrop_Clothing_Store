import { NextResponse } from 'next/server'
import crypto from 'crypto'
import { query } from '@/lib/db'
import { ensureCommerceSchema } from '@/lib/db/commerceSchema'
import { sendOrderConfirmationWhatsApp } from '@/lib/services/whatsapp'

export async function POST(request) {
  try {
    await ensureCommerceSchema()
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId } = await request.json()
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json({ error: 'Missing payment fields' }, { status: 400 })
    }
    const expected = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex')
    if (expected !== razorpay_signature) {
      return NextResponse.json({ error: 'Payment verification failed' }, { status: 400 })
    }
    if (orderId) {
      // Check if this is a COD order to set proper payment status
      const orderCheck = await query(
        `SELECT COALESCE(NULLIF(payment_mode, ''), NULLIF(payment_method, ''), 'razorpay') AS payment_mode,
                order_number,
                payment_status,
                COALESCE(total, ROUND(total_amount * 100))::bigint AS total_paise,
                shipping_address,
                guest_phone,
                user_id,
                guest_email
         FROM orders WHERE id = $1 LIMIT 1`,
        [orderId]
      )

      if (!orderCheck.rows.length) {
        return NextResponse.json({ error: 'Order not found' }, { status: 404 })
      }

      const orderRow = orderCheck.rows[0]

      // Guard: reject if already paid (prevents duplicate processing)
      if (orderRow.payment_status === 'paid' || orderRow.payment_status === 'cod_prepaid') {
        return NextResponse.json({ error: 'Payment already processed for this order' }, { status: 409 })
      }

      const isCod = orderRow.payment_mode === 'cod'
      const paymentStatus = isCod ? 'cod_prepaid' : 'paid'

      await query(
        `UPDATE orders
         SET payment_status = $1,
             order_status = CASE WHEN COALESCE(order_status, status, 'pending') = 'pending' THEN 'processing' ELSE COALESCE(order_status, status, 'pending') END,
             status = CASE WHEN COALESCE(status, order_status, 'pending') = 'pending' THEN 'processing' ELSE COALESCE(order_status, status, 'pending') END,
             payment_id = $2, razorpay_order_id = $3
         WHERE id = $4`,
        [paymentStatus, razorpay_payment_id, razorpay_order_id, orderId]
      )

      // Send WhatsApp order confirmation (non-blocking)
      if (orderRow) {
        const shipping = orderRow.shipping_address || {}
        const phone = shipping.phone || orderRow.guest_phone || ''
        const customerName = shipping.name || [shipping.firstName, shipping.lastName].filter(Boolean).join(' ') || 'Customer'
        const totalRs = Math.round(Number(orderRow.total_paise || 0) / 100)
        if (phone) {
          sendOrderConfirmationWhatsApp({
            phone,
            orderNumber: orderRow.order_number,
            total: totalRs,
            customerName,
          }).catch((err) => {
            console.error('WhatsApp confirmation error:', err)
          })
        }
      }
    }
    return NextResponse.json({ success: true, paymentId: razorpay_payment_id })
  } catch (err) {
    return NextResponse.json({ error: 'Verification error' }, { status: 500 })
  }
}
