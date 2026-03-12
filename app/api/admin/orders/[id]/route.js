import { NextResponse } from 'next/server'
import { getAdminFromRequest } from '@/lib/auth'
import { getAdminOrderDetail, updateAdminOrderStatus } from '@/lib/services/adminOrders'

export async function GET(request, { params }) {
  const admin = getAdminFromRequest(request)
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const order = await getAdminOrderDetail(params.id)
    if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    return NextResponse.json({ order })
  } catch (error) {
    console.error('Load admin order detail failed:', error)
    return NextResponse.json({ error: 'Failed to load order details' }, { status: 500 })
  }
}

export async function PATCH(request, { params }) {
  const admin = getAdminFromRequest(request)
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const { orderStatus } = await request.json()
    await updateAdminOrderStatus(params.id, orderStatus)
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Patch admin order failed:', error)
    return NextResponse.json({ error: error.message || 'Failed to update order' }, { status: 400 })
  }
}
