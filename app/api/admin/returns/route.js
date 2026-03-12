import { NextResponse } from 'next/server'
import { listAllReturns, updateReturnStatus } from '@/lib/data/returnRequests'

export async function GET() {
  try {
    const returns = await listAllReturns()
    return NextResponse.json({ returns })
  } catch {
    return NextResponse.json({ error: 'Failed to load returns' }, { status: 500 })
  }
}

export async function PATCH(request) {
  try {
    const body = await request.json()
    const { id, status, adminNotes } = body

    if (!id || !status) {
      return NextResponse.json({ error: 'Return ID and status are required' }, { status: 400 })
    }

    const valid = ['pending', 'approved', 'rejected', 'completed']
    if (!valid.includes(status)) {
      return NextResponse.json({ error: `Invalid status. Allowed: ${valid.join(', ')}` }, { status: 400 })
    }

    const updated = await updateReturnStatus(id, status, adminNotes || null)
    return NextResponse.json({ success: true, returnRequest: updated })
  } catch (err) {
    console.error('Admin return update error:', err)
    return NextResponse.json({ error: 'Failed to update return' }, { status: 500 })
  }
}
