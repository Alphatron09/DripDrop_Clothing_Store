import { query } from '@/lib/db'
import { ensureCommerceSchema } from '@/lib/db/commerceSchema'
import { ORDER_STATUSES, isValidOrderStatus } from '@/lib/constants/orders'
import { sendOrderStatusEmail } from '@/lib/services/orderEmails'
import { sendOrderStatusWhatsApp } from '@/lib/services/whatsapp'

const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())

const groupKeyForDate = (value) => {
  const now = new Date()
  const orderDate = new Date(value)
  const diffDays = Math.floor((startOfDay(now) - startOfDay(orderDate)) / (24 * 60 * 60 * 1000))

  if (diffDays <= 0) return 'today'
  if (diffDays === 1) return 'yesterday'
  return 'older'
}

const groupLabelMap = {
  today: 'Today',
  yesterday: 'Yesterday',
  older: 'Older dates',
}

const formatAddressObject = (row) => {
  const shipping = row.shipping_address || row.address_snapshot || {}
  const name = row.address_name || shipping.name || [shipping.firstName, shipping.lastName].filter(Boolean).join(' ').trim()
  return {
    name,
    phone: row.address_phone || shipping.phone || row.guest_phone || '',
    line1: shipping.line1 || row.address_line || '',
    line2: shipping.line2 || '',
    city: shipping.city || row.address_city || '',
    state: shipping.state || row.address_state || '',
    postalCode: shipping.pincode || shipping.postalCode || row.address_postal_code || '',
    country: shipping.country || row.address_country || 'India',
  }
}

export async function listAdminOrderGroups() {
  await ensureCommerceSchema()
  const res = await query(
    `SELECT
        o.id,
        o.order_number,
        COALESCE(o.total, ROUND(o.total_amount * 100))::bigint AS total_paise,
        COALESCE(NULLIF(o.payment_mode, ''), NULLIF(o.payment_method, ''), 'razorpay') AS payment_mode,
        COALESCE(o.order_status, o.status, 'pending') AS order_status,
        COALESCE(
          NULLIF(a.name, ''),
          NULLIF(o.shipping_address->>'name', ''),
          NULLIF(CONCAT_WS(' ', o.shipping_address->>'firstName', o.shipping_address->>'lastName'), ''),
          NULLIF(CONCAT_WS(' ', o.address_snapshot->>'firstName', o.address_snapshot->>'lastName'), ''),
          'Guest customer'
        ) AS customer_name,
        COALESCE((
          SELECT STRING_AGG(item_name, ', ')
          FROM (
            SELECT DISTINCT COALESCE(p.name, oi.product_name, 'Product') AS item_name
            FROM order_items oi
            LEFT JOIN products p ON p.id = oi.product_id
            WHERE oi.order_id = o.id
            ORDER BY item_name
            LIMIT 3
          ) product_names
        ), 'No items') AS products_summary,
        COALESCE((
          SELECT SUM(oi.quantity)::int
          FROM order_items oi
          WHERE oi.order_id = o.id
        ), 0) AS item_count,
        o.created_at
     FROM orders o
     LEFT JOIN addresses a ON a.id = o.address_id
     ORDER BY o.created_at DESC
     LIMIT 250`
  )

  const groups = {
    today: [],
    yesterday: [],
    older: [],
  }

  for (const row of res.rows) {
    const key = groupKeyForDate(row.created_at)
    groups[key].push({
      id: row.id,
      orderNumber: row.order_number,
      totalPaise: Number(row.total_paise || 0),
      paymentMode: row.payment_mode,
      orderStatus: row.order_status,
      customerName: row.customer_name || 'Guest customer',
      productsSummary: row.products_summary || 'No items',
      itemCount: Number(row.item_count || 0),
      createdAt: row.created_at,
    })
  }

  return Object.entries(groups).map(([key, orders]) => ({
    key,
    label: groupLabelMap[key],
    orders,
  }))
}

export async function getAdminOrderDetail(orderId) {
  await ensureCommerceSchema()

  const orderRes = await query(
    `SELECT
        o.id,
        o.order_number,
        COALESCE(o.total, ROUND(o.total_amount * 100))::bigint AS total_paise,
        o.total_amount,
        COALESCE(NULLIF(o.payment_mode, ''), NULLIF(o.payment_method, ''), 'razorpay') AS payment_mode,
        COALESCE(o.order_status, o.status, 'pending') AS order_status,
        o.payment_status,
        o.created_at,
        o.shipping_address,
        o.address_snapshot,
        o.guest_email,
        o.guest_phone,
        a.name AS address_name,
        a.phone AS address_phone,
        a.address_line,
        a.city AS address_city,
        a.state AS address_state,
        a.postal_code AS address_postal_code,
        a.country AS address_country
     FROM orders o
     LEFT JOIN addresses a ON a.id = o.address_id
     WHERE o.id = $1
     LIMIT 1`,
    [orderId]
  )

  const row = orderRes.rows[0]
  if (!row) return null

  const itemsRes = await query(
    `SELECT
        oi.id,
        COALESCE(oi.product_id::text, pv.product_id::text, '') AS product_id,
        COALESCE(p.name, oi.product_name, 'Product') AS product_name,
        oi.quantity,
        COALESCE(oi.unit_price, ROUND(oi.price_at_purchase * 100))::bigint AS price_paise
     FROM order_items oi
     LEFT JOIN products p ON p.id = oi.product_id
     LEFT JOIN product_variants pv ON pv.id = COALESCE(oi.product_variant_id, oi.variant_id)
     WHERE oi.order_id = $1
     ORDER BY oi.created_at ASC, oi.id ASC`,
    [orderId]
  )

  const shippingAddress = formatAddressObject(row)

  return {
    id: row.id,
    orderNumber: row.order_number,
    totalPaise: Number(row.total_paise || 0),
    paymentMode: row.payment_mode,
    orderStatus: row.order_status,
    paymentStatus: row.payment_status,
    createdAt: row.created_at,
    customerName: shippingAddress.name || 'Guest customer',
    phone: shippingAddress.phone || row.guest_phone || '',
    shippingAddress,
    items: itemsRes.rows.map((item) => ({
      id: item.id,
      productId: item.product_id,
      productName: item.product_name,
      quantity: Number(item.quantity || 0),
      pricePaise: Number(item.price_paise || 0),
    })),
  }
}

export async function updateAdminOrderStatus(orderId, orderStatus) {
  const normalized = String(orderStatus || '').trim().toLowerCase()
  if (!isValidOrderStatus(normalized)) {
    throw new Error(`Invalid order status. Allowed values: ${ORDER_STATUSES.join(', ')}`)
  }

  await ensureCommerceSchema()
  const res = await query(
    `UPDATE orders
     SET order_status = $1,
         status = $1
     WHERE id = $2
     RETURNING id, order_number, guest_email,
       COALESCE(
         NULLIF((shipping_address->>'name')::text, ''),
         NULLIF(CONCAT_WS(' ', shipping_address->>'firstName', shipping_address->>'lastName'), ''),
         'Customer'
       ) AS customer_name`,
    [normalized, orderId]
  )

  const updated = res.rows[0]
  if (updated) {
    sendOrderStatusEmail({
      email: updated.guest_email,
      orderNumber: updated.order_number,
      customerName: updated.customer_name,
      newStatus: normalized,
    }).catch((err) => {
      console.error('Order status email error:', err)
    })

    // Send WhatsApp status update (non-blocking)
    const orderPhoneRes = await query(
      `SELECT shipping_address, guest_phone FROM orders WHERE id = $1 LIMIT 1`,
      [orderId]
    ).catch(() => ({ rows: [] }))
    const orderRow = orderPhoneRes.rows[0]
    if (orderRow) {
      const shipping = orderRow.shipping_address || {}
      const phone = shipping.phone || orderRow.guest_phone || ''
      if (phone) {
        sendOrderStatusWhatsApp({
          phone,
          orderNumber: updated.order_number,
          newStatus: normalized,
          customerName: updated.customer_name,
        }).catch((err) => {
          console.error('WhatsApp status update error:', err)
        })
      }
    }
  }

  return Boolean(updated?.id)
}
