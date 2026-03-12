export const COUPON_RULES = Object.freeze({
  WELCOME15: { type: 'percent', value: 15, label: '15% discount applied!' },
  DRIP10: { type: 'percent', value: 10, label: '10% discount applied!' },
  VIP20: { type: 'percent', value: 20, label: '20% discount applied!' },
})

export const normalizeCouponCode = (code) => String(code || '').trim().toUpperCase()

export const getCouponRule = (code) => COUPON_RULES[normalizeCouponCode(code)] || null

export const calculateCouponDiscount = (subtotalAmount, code) => {
  const subtotal = Math.max(0, Number(subtotalAmount || 0))
  const rule = getCouponRule(code)
  if (!rule) return 0

  if (rule.type === 'percent') {
    return Math.round(subtotal * (rule.value / 100))
  }

  return 0
}

export const getCouponFeedback = (code) => {
  const rule = getCouponRule(code)
  if (!rule) {
    return { success: false, message: 'Invalid coupon code' }
  }
  return {
    success: true,
    message: rule.label,
    code: normalizeCouponCode(code),
  }
}
