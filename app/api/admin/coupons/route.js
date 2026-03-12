import { NextResponse } from 'next/server'
import { listCoupons, createCoupon, updateCoupon, deleteCoupon } from '@/lib/data/coupons'

export async function GET() {
  try {
    const coupons = await listCoupons()
    return NextResponse.json({ coupons })
  } catch (err) {
    return NextResponse.json({ error: 'Failed to load coupons' }, { status: 500 })
  }
}

export async function POST(request) {
  try {
    const body = await request.json()
    const { code, type, value, minOrderAmount, maxUses, expiresAt } = body

    if (!code || !value) {
      return NextResponse.json({ error: 'Code and value are required' }, { status: 400 })
    }

    const coupon = await createCoupon({ code, type, value, minOrderAmount, maxUses, expiresAt })
    return NextResponse.json({ coupon }, { status: 201 })
  } catch (err) {
    if (err?.code === '23505') {
      return NextResponse.json({ error: 'Coupon code already exists' }, { status: 409 })
    }
    return NextResponse.json({ error: 'Failed to create coupon' }, { status: 500 })
  }
}

export async function PUT(request) {
  try {
    const body = await request.json()
    const { id, ...fields } = body

    if (!id) {
      return NextResponse.json({ error: 'Coupon ID is required' }, { status: 400 })
    }

    const coupon = await updateCoupon(id, fields)
    if (!coupon) {
      return NextResponse.json({ error: 'Coupon not found' }, { status: 404 })
    }
    return NextResponse.json({ coupon })
  } catch (err) {
    return NextResponse.json({ error: 'Failed to update coupon' }, { status: 500 })
  }
}

export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json({ error: 'Coupon ID is required' }, { status: 400 })
    }

    const deleted = await deleteCoupon(id)
    if (!deleted) {
      return NextResponse.json({ error: 'Coupon not found' }, { status: 404 })
    }
    return NextResponse.json({ success: true })
  } catch (err) {
    return NextResponse.json({ error: 'Failed to delete coupon' }, { status: 500 })
  }
}
