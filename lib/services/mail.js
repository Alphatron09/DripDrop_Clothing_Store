import nodemailer from 'nodemailer'
import { getStoreSettings } from '@/lib/data/adminSettings'

const createTransport = () => {
  const host = process.env.SMTP_HOST
  const port = Number(process.env.SMTP_PORT || 587)
  const user = process.env.SMTP_USER
  const pass = process.env.SMTP_PASS

  if (!host || !user || !pass) return null

  return nodemailer.createTransport({
    host,
    port,
    secure: String(process.env.SMTP_SECURE || '').toLowerCase() === 'true' || port === 465,
    auth: {
      user,
      pass,
    },
  })
}

const formatAddress = (address = {}) => [
  address.name || [address.firstName, address.lastName].filter(Boolean).join(' ').trim(),
  [address.line1, address.line2].filter(Boolean).join(', '),
  [address.city, address.state, address.pincode || address.postalCode].filter(Boolean).join(', '),
  address.country,
].filter(Boolean).join('\n')

export async function sendAdminOrderNotification(order) {
  const transport = createTransport()
  if (!transport) {
    console.warn('SMTP is not configured. Skipping admin order notification email.')
    return { skipped: true }
  }

  const settings = await getStoreSettings()
  const recipient = settings.adminNotificationEmail || process.env.ADMIN_EMAIL
  if (!recipient) {
    console.warn('No admin notification email configured. Skipping admin order notification email.')
    return { skipped: true }
  }

  const items = Array.isArray(order?.items) ? order.items : []
  const subject = `New order received: ${order.orderNumber || order.orderId || 'Drip Drop'}`
  const text = [
    `Order ID: ${order.orderNumber || order.orderId || ''}`,
    `Customer: ${order.customerName || 'Guest customer'}`,
    `Payment Mode: ${order.paymentMode || 'razorpay'}`,
    `Total Amount: Rs. ${Number(order.totalAmount || 0).toLocaleString('en-IN')}`,
    '',
    'Shipping Address:',
    formatAddress(order.shippingAddress),
    '',
    'Items:',
    ...items.map((item) => `- ${item.productId} | ${item.name} | Qty ${item.quantity} | Rs. ${Number(item.price || 0).toLocaleString('en-IN')}`),
  ].join('\n')

  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111">
      <h2 style="margin-bottom:12px">New order received</h2>
      <p><strong>Order ID:</strong> ${order.orderNumber || order.orderId || ''}</p>
      <p><strong>Customer:</strong> ${order.customerName || 'Guest customer'}</p>
      <p><strong>Payment Mode:</strong> ${order.paymentMode || 'razorpay'}</p>
      <p><strong>Total Amount:</strong> Rs. ${Number(order.totalAmount || 0).toLocaleString('en-IN')}</p>
      <p><strong>Shipping Address:</strong><br />${formatAddress(order.shippingAddress).replace(/\n/g, '<br />')}</p>
      <table cellpadding="8" cellspacing="0" style="border-collapse:collapse;border:1px solid #ddd;width:100%;margin-top:16px">
        <thead>
          <tr>
            <th align="left" style="border:1px solid #ddd">Product ID</th>
            <th align="left" style="border:1px solid #ddd">Product Name</th>
            <th align="left" style="border:1px solid #ddd">Quantity</th>
            <th align="left" style="border:1px solid #ddd">Price</th>
          </tr>
        </thead>
        <tbody>
          ${items.map((item) => `
            <tr>
              <td style="border:1px solid #ddd">${item.productId || ''}</td>
              <td style="border:1px solid #ddd">${item.name || ''}</td>
              <td style="border:1px solid #ddd">${item.quantity || 0}</td>
              <td style="border:1px solid #ddd">Rs. ${Number(item.price || 0).toLocaleString('en-IN')}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `

  const from = process.env.SMTP_FROM || process.env.SMTP_USER
  await transport.sendMail({ to: recipient, from, subject, text, html })
  return { success: true }
}

