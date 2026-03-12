const WHATSAPP_API_URL = 'https://graph.facebook.com/v18.0'

function getConfig() {
  return {
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN,
  }
}

export async function sendWhatsAppMessage({ phone, message }) {
  const { phoneNumberId, accessToken } = getConfig()
  if (!phoneNumberId || !accessToken) {
    console.warn('WhatsApp not configured. Skipping message.')
    return { skipped: true }
  }

  // Normalize Indian phone numbers
  let normalizedPhone = String(phone || '').replace(/\D/g, '')
  if (normalizedPhone.startsWith('0')) normalizedPhone = normalizedPhone.slice(1)
  if (normalizedPhone.length === 10) normalizedPhone = '91' + normalizedPhone
  if (!normalizedPhone.startsWith('91')) normalizedPhone = '91' + normalizedPhone

  try {
    const res = await fetch(`${WHATSAPP_API_URL}/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: normalizedPhone,
        type: 'text',
        text: { body: message },
      }),
    })

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}))
      console.error('WhatsApp API error:', errorData)
      return { error: true, details: errorData }
    }

    return { success: true }
  } catch (err) {
    console.error('WhatsApp send error:', err)
    return { error: true }
  }
}

export async function sendOrderConfirmationWhatsApp({ phone, orderNumber, total, customerName }) {
  const message = [
    `Hi ${customerName || 'there'}! Your Drip Drop order is confirmed.`,
    '',
    `Order: #${orderNumber}`,
    `Total: Rs. ${Number(total || 0).toLocaleString('en-IN')}`,
    '',
    'We will notify you when it ships. Thank you for shopping with us!',
    '',
    '- Team Drip Drop',
  ].join('\n')

  return sendWhatsAppMessage({ phone, message })
}

export async function sendOrderStatusWhatsApp({ phone, orderNumber, newStatus, customerName }) {
  const statusMessages = {
    processing: 'is being processed',
    shipped: 'has been shipped and is on its way',
    delivered: 'has been delivered',
    cancelled: 'has been cancelled',
  }

  const statusText = statusMessages[newStatus] || `status updated to ${newStatus}`

  const message = [
    `Hi ${customerName || 'there'}!`,
    '',
    `Your Drip Drop order #${orderNumber} ${statusText}.`,
    '',
    newStatus === 'shipped' ? 'Please allow 3-7 business days for delivery.' : '',
    newStatus === 'delivered' ? 'We hope you love your purchase!' : '',
    '',
    '- Team Drip Drop',
  ].filter(Boolean).join('\n')

  return sendWhatsAppMessage({ phone, message })
}
