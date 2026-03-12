import { NextResponse } from 'next/server'
import { getCouponRule, normalizeCouponCode, calculateCouponDiscount } from '@/lib/coupons'
import { validateDbCoupon } from '@/lib/data/coupons'
import { getRedisClient } from '@/lib/redis'

const COUPON_RATE_LIMIT = 10
const COUPON_RATE_WINDOW = 60

async function checkCouponRateLimit(request) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    || request.headers.get('x-real-ip')
    || 'unknown'
  try {
    const client = await getRedisClient()
    if (!client) return true
    const key = `coupon:rate:${ip}`
    const count = await client.incr(key)
    if (count === 1) await client.expire(key, COUPON_RATE_WINDOW)
    return count <= COUPON_RATE_LIMIT
  } catch {
    return true
  }
}

export async function POST(request) {
  try {
    const allowed = await checkCouponRateLimit(request)
    if (!allowed) {
      return NextResponse.json({ valid: false, message: 'Too many attempts. Try again later.' }, { status: 429 })
    }

    const body = await request.json().catch(() => null)
    const code = normalizeCouponCode(body?.code)
    const subtotal = Math.max(0, Number(body?.subtotal || 0))
    const subtotalPaise = Math.round(subtotal * 100)

    // Try DB coupons first
    try {
      const dbResult = await validateDbCoupon(code, subtotalPaise)
      if (dbResult) {
        return NextResponse.json(dbResult)
      }
    } catch {
      // DB not available, fall through to hardcoded
    }

    // Fallback to hardcoded coupons
    const rule = getCouponRule(code)
    if (!rule) {
      return NextResponse.json({ valid: false, message: 'Invalid coupon code' })
    }

    const discountAmount = calculateCouponDiscount(subtotal, code)
    const rate = rule.type === 'percent' ? rule.value / 100 : 0

    return NextResponse.json({
      valid: true,
      code,
      discount: rate,
      discountAmount,
      message: rule.label,
    })
  } catch {
    return NextResponse.json({ valid: false, message: 'Failed to validate coupon' }, { status: 500 })
  }
}
