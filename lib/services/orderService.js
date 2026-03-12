import { v4 as uuidv4 } from 'uuid'
import pool from '@/lib/db'
import { ensureCommerceSchema } from '@/lib/db/commerceSchema'
import { getCouponRule, calculateCouponDiscount, normalizeCouponCode } from '@/lib/coupons'
import { getBillingSettings } from '@/lib/data/site'
import { sendAdminOrderNotification } from '@/lib/services/mail'

export class OrderServiceError extends Error {
  constructor(message, status = 400, code = 'ORDER_ERROR', details = null) {
    super(message)
    this.name = 'OrderServiceError'
    this.status = status
    this.code = code
    this.details = details
  }
}

const toPaise = (value) => Math.round(Number(value || 0) * 100)
const toMoney = (value) => Number((Math.round(Number(value || 0) * 100) / 100).toFixed(2))

const generateOrderNumber = () => {
  const year = new Date().getFullYear()
  const random = Math.floor(Math.random() * 90000) + 10000
  return `DD-${year}-${random}`
}

const normalizeAddress = (address = {}) => ({
  firstName: String(address.firstName || '').trim(),
  lastName: String(address.lastName || '').trim(),
  email: String(address.email || '').trim().toLowerCase(),
  phone: String(address.phone || '').trim(),
  line1: String(address.line1 || '').trim(),
  line2: String(address.line2 || '').trim(),
  city: String(address.city || '').trim(),
  state: String(address.state || '').trim(),
  pincode: String(address.pincode || '').trim(),
  country: String(address.country || 'India').trim(),
})

const validateOrderInput = ({ items, address }) => {
  if (!Array.isArray(items) || items.length === 0) {
    throw new OrderServiceError('Cart is empty', 400, 'EMPTY_CART')
  }

  const normalizedAddress = normalizeAddress(address)
  const requiredAddressFields = ['firstName', 'lastName', 'email', 'phone', 'line1', 'city', 'state', 'pincode']
  const missingAddressField = requiredAddressFields.find((field) => !normalizedAddress[field])
  if (missingAddressField) {
    throw new OrderServiceError('Shipping address is incomplete', 400, 'INVALID_ADDRESS', { field: missingAddressField })
  }

  for (const item of items) {
    const variantId = item?.variant?.variantId || item?.variantId || null
    const quantity = Number(item?.quantity || 0)
    if (!variantId) {
      throw new OrderServiceError('Each cart item must include a variant id', 400, 'MISSING_VARIANT_ID')
    }
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new OrderServiceError('Invalid quantity in cart', 400, 'INVALID_QUANTITY')
    }
  }

  return normalizedAddress
}

const loadAndLockVariant = async (client, variantId) => {
  const res = await client.query(
    `SELECT
        pv.id,
        pv.product_id,
        pv.size,
        pv.color,
        pv.stock,
        COALESCE(NULLIF(pv.price, 0), NULLIF(p.price, 0), ROUND(COALESCE(p.discounted_price, p.base_price) * 100))::int AS unit_price_paise,
        p.name AS product_name,
        COALESCE(NULLIF(p.brand_name, ''), b.name, '') AS brand_name,
        COALESCE(p.free_shipping, false) AS free_shipping,
        img.url AS image_url
     FROM product_variants pv
     JOIN products p ON p.id = pv.product_id
     LEFT JOIN brands b ON b.id = p.brand_id
     LEFT JOIN LATERAL (
       SELECT url
       FROM product_images
       WHERE product_id = p.id
       ORDER BY is_primary DESC, sort_order ASC
       LIMIT 1
     ) img ON true
     WHERE pv.id = $1
     FOR UPDATE`,
    [variantId]
  )

  return res.rows[0] || null
}

const buildShippingDetail = (billingSettings, preparedItems) => {
  if (billingSettings.shippingEnabled === false) {
    return {
      id: 'disabled',
      name: 'Shipping Disabled',
      price: 0,
    }
  }

  const allFreeShipping = preparedItems.length > 0 && preparedItems.every((item) => item.variant.free_shipping === true)
  return {
    id: 'default',
    name: 'Standard Shipping',
    price: allFreeShipping ? 0 : Number(billingSettings.defaultShippingCost ?? billingSettings.shippingStandard ?? 0),
  }
}

export async function createOrderWithStockLock(payload) {
  await ensureCommerceSchema()

  const {
    userId = null,
    items = [],
    address = {},
    coupon = null,
    paymentMethod = 'razorpay',
  } = payload || {}

  const normalizedAddress = validateOrderInput({ items, address })
  const billingSettings = await getBillingSettings()
  const couponCode = normalizeCouponCode(coupon)
  if (couponCode && !getCouponRule(couponCode)) {
    throw new OrderServiceError('Invalid coupon code', 400, 'INVALID_COUPON')
  }

  const orderId = uuidv4()
  const orderNumber = generateOrderNumber()

  const client = await pool.connect()
  let notificationPayload = null

  try {
    await client.query('BEGIN')

    let subtotalPaise = 0
    const preparedItems = []

    for (const cartItem of items) {
      const variantId = cartItem?.variant?.variantId || cartItem?.variantId
      const quantity = Number(cartItem?.quantity || 0)
      const variant = await loadAndLockVariant(client, variantId)

      if (!variant) {
        throw new OrderServiceError('Requested item variant is not available', 400, 'INVALID_VARIANT', { variantId })
      }
      if (variant.stock < quantity) {
        throw new OrderServiceError('One or more items are out of stock', 409, 'INSUFFICIENT_STOCK', {
          variantId,
          availableStock: variant.stock,
          requestedQuantity: quantity,
        })
      }

      await client.query(
        'UPDATE product_variants SET stock = stock - $1 WHERE id = $2',
        [quantity, variant.id]
      )
      await client.query(
        'UPDATE products SET stock_quantity = GREATEST(COALESCE(stock_quantity, 0) - $1, 0) WHERE id = $2',
        [quantity, variant.product_id]
      )

      const unitPricePaise = Number(variant.unit_price_paise || 0)
      const lineTotalPaise = unitPricePaise * quantity
      subtotalPaise += lineTotalPaise

      preparedItems.push({
        variant,
        quantity,
        unitPricePaise,
        lineTotalPaise,
      })
    }

    const shippingDetail = buildShippingDetail(billingSettings, preparedItems)
    const discountPaise = Math.max(0, calculateCouponDiscount(subtotalPaise, couponCode))
    const taxablePaise = Math.max(0, subtotalPaise - discountPaise)
    const taxRate = Number(billingSettings.taxRate ?? billingSettings.gstRate ?? 0)
    const taxEnabled = billingSettings.taxEnabled !== false && billingSettings.gstEnabled !== false
    const gstPaise = taxEnabled
      ? Math.round(taxablePaise * (taxRate / 100))
      : 0
    const shippingPaise = Math.max(0, toPaise(shippingDetail.price))
    const totalPaise = taxablePaise + gstPaise + shippingPaise
    const totalAmount = toMoney(totalPaise / 100)
    const customerName = [normalizedAddress.firstName, normalizedAddress.lastName].filter(Boolean).join(' ').trim()

    // COD prepay calculation: Rs.100 per item quantity (configurable via billing settings)
    const isCod = paymentMethod === 'cod'
    const codPrepayPerItem = Number(billingSettings.codPrepayPerItem ?? 100)
    const totalItemCount = preparedItems.reduce((sum, item) => sum + item.quantity, 0)
    const codPrepayAmount = isCod ? Math.min(codPrepayPerItem * totalItemCount * 100, totalPaise) : 0

    const addressRes = await client.query(
      `INSERT INTO addresses
        (user_id, name, phone, address_line, city, state, postal_code, country)
       VALUES
        ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id`,
      [
        userId || null,
        customerName || 'Customer',
        normalizedAddress.phone || null,
        [normalizedAddress.line1, normalizedAddress.line2].filter(Boolean).join(', '),
        normalizedAddress.city,
        normalizedAddress.state,
        normalizedAddress.pincode,
        normalizedAddress.country,
      ]
    )

    const addressId = addressRes.rows[0].id
    const shippingAddress = {
      ...normalizedAddress,
      name: customerName,
      postalCode: normalizedAddress.pincode,
      shipping: shippingDetail,
    }

    await client.query(
      `INSERT INTO orders
        (id, order_number, user_id, address_id, guest_email, guest_phone, total_amount, payment_status, order_status,
         shipping_address, status, address_snapshot, subtotal, discount, shipping, gst, total, coupon_code,
         payment_mode, payment_method, cod_prepay_amount)
       VALUES
        ($1,$2,$3,$4,$5,$6,$7,$8,$9,
         $10,$11,$12,$13,$14,$15,$16,$17,$18,
         $19,$20,$21)`,
      [
        orderId,
        orderNumber,
        userId || null,
        addressId,
        normalizedAddress.email || null,
        normalizedAddress.phone || null,
        totalAmount,
        isCod ? 'cod_pending' : 'pending',
        'pending',
        shippingAddress,
        'pending',
        shippingAddress,
        subtotalPaise,
        discountPaise,
        shippingPaise,
        gstPaise,
        totalPaise,
        couponCode || null,
        paymentMethod,
        paymentMethod,
        codPrepayAmount,
      ]
    )

    for (const item of preparedItems) {
      await client.query(
        `INSERT INTO order_items
          (id, order_id, product_variant_id, product_id, variant_id, product_name, brand_name, size, color, image_url,
           quantity, price_at_purchase, unit_price, total_price)
         VALUES
          ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,
           $11,$12,$13,$14)`,
        [
          uuidv4(),
          orderId,
          item.variant.id,
          item.variant.product_id,
          item.variant.id,
          item.variant.product_name,
          item.variant.brand_name || null,
          item.variant.size || null,
          item.variant.color || null,
          item.variant.image_url || null,
          item.quantity,
          toMoney(item.unitPricePaise / 100),
          item.unitPricePaise,
          item.lineTotalPaise,
        ]
      )
    }

    await client.query('COMMIT')

    notificationPayload = {
      orderId,
      orderNumber,
      totalAmount,
      paymentMode: paymentMethod,
      customerName,
      shippingAddress,
      items: preparedItems.map((item) => ({
        productId: item.variant.product_id,
        name: item.variant.product_name,
        quantity: item.quantity,
        price: toMoney(item.unitPricePaise / 100),
      })),
    }

    return {
      orderId,
      orderNumber,
      subtotalPaise,
      discountPaise,
      gstPaise,
      shippingPaise,
      totalPaise,
      totalAmount,
      couponCode: couponCode || null,
      shipping: shippingDetail,
      paymentMethod,
      codPrepayAmount,
    }
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
    if (notificationPayload) {
      sendAdminOrderNotification(notificationPayload).catch((emailError) => {
        console.error('Admin order notification failed:', emailError)
      })
    }
  }
}
