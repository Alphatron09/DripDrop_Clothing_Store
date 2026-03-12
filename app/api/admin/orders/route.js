import { NextResponse } from 'next/server'
import { getAdminFromRequest } from '@/lib/auth'
import { listAdminOrderGroups, updateAdminOrderStatus } from '@/lib/services/adminOrders'

export async function GET(request) {
  const admin = getAdminFromRequest(request)
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const groups = await listAdminOrderGroups()
    return NextResponse.json({ groups })
  } catch (error) {
    console.error('List admin orders failed:', error)
    return NextResponse.json({ error: 'Failed to load orders' }, { status: 500 })
  }
}

export async function PUT(request) {
  const admin = getAdminFromRequest(request)
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const { id, orderStatus } = await request.json()
    if (!id) return NextResponse.json({ error: 'Order id required' }, { status: 400 })

    await updateAdminOrderStatus(id, orderStatus)
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Update admin order failed:', error)
    return NextResponse.json({ error: error.message || 'Failed to update order' }, { status: 400 })
  }
}
