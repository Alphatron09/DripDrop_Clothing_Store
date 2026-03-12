export const ORDER_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled']

export const PAYMENT_STATUSES = ['pending', 'paid', 'failed', 'refunded']

export const isValidOrderStatus = (value) => ORDER_STATUSES.includes(String(value || '').toLowerCase())

