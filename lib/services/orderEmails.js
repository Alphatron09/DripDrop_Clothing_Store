import nodemailer from 'nodemailer'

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
    auth: { user, pass },
  })
}

const statusMessages = {
  processing: {
    subject: (orderNumber) => `Your order #${orderNumber} is being processed`,
    heading: 'Order Confirmed',
    body: 'Your order has been confirmed and is being processed. We will notify you when it ships.',
  },
  shipped: {
    subject: (orderNumber) => `Your order #${orderNumber} has been shipped!`,
    heading: 'Order Shipped',
    body: 'Great news! Your order has been shipped and is on its way to you. Please allow 3-7 business days for delivery.',
  },
  delivered: {
    subject: (orderNumber) => `Your order #${orderNumber} has been delivered`,
    heading: 'Order Delivered',
    body: 'Your order has been delivered. We hope you love your purchase! If you have any issues, please contact our support team.',
  },
  cancelled: {
    subject: (orderNumber) => `Your order #${orderNumber} has been cancelled`,
    heading: 'Order Cancelled',
    body: 'Your order has been cancelled. If you paid online, your refund will be processed within 5-7 business days.',
  },
}

export async function sendOrderStatusEmail({ email, orderNumber, customerName, newStatus }) {
  if (!email) return { skipped: true, reason: 'no email' }

  const transport = createTransport()
  if (!transport) return { skipped: true, reason: 'smtp not configured' }

  const template = statusMessages[newStatus]
  if (!template) return { skipped: true, reason: 'no template for status' }

  const from = process.env.SMTP_FROM || process.env.SMTP_USER
  const subject = template.subject(orderNumber)

  const html = `
    <div style="font-family:'Inter',Arial,sans-serif;max-width:600px;margin:0 auto;color:#111">
      <div style="padding:32px 24px;background:#111;text-align:center">
        <h1 style="color:#fff;font-size:20px;font-weight:700;margin:0;letter-spacing:0.05em">DRIP DROP</h1>
      </div>
      <div style="padding:32px 24px">
        <h2 style="font-size:22px;font-weight:700;margin:0 0 12px">${template.heading}</h2>
        <p style="font-size:14px;color:#555;margin:0 0 20px">Hi ${customerName || 'there'},</p>
        <p style="font-size:14px;color:#333;margin:0 0 20px">${template.body}</p>
        <div style="padding:16px 20px;background:#f8f8f8;border:1px solid #eaeaea;margin-bottom:20px">
          <p style="font-size:12px;color:#888;text-transform:uppercase;letter-spacing:0.08em;margin:0 0 4px">Order Number</p>
          <p style="font-size:16px;font-weight:700;margin:0">${orderNumber}</p>
        </div>
        <div style="padding:16px 20px;background:#f8f8f8;border:1px solid #eaeaea;margin-bottom:20px">
          <p style="font-size:12px;color:#888;text-transform:uppercase;letter-spacing:0.08em;margin:0 0 4px">Status</p>
          <p style="font-size:16px;font-weight:700;margin:0;text-transform:capitalize">${newStatus}</p>
        </div>
        <p style="font-size:13px;color:#888;margin:24px 0 0">If you have any questions, reply to this email or contact our support team.</p>
      </div>
      <div style="padding:20px 24px;background:#f8f8f8;text-align:center;font-size:12px;color:#999">
        <p style="margin:0">&copy; ${new Date().getFullYear()} Drip Drop. All rights reserved.</p>
      </div>
    </div>
  `

  try {
    await transport.sendMail({ to: email, from, subject, html })
    return { success: true }
  } catch (err) {
    console.error('Order status email failed:', err)
    return { error: true }
  }
}
