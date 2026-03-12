import { NextResponse } from 'next/server'
import { getUserFromRequest } from '@/lib/auth'
import { listUserAddresses, createAddress, updateAddress, deleteAddress } from '@/lib/data/addresses'

export async function GET(request) {
  try {
    const user = getUserFromRequest(request)
    if (!user?.user_id) {
      return NextResponse.json({ error: 'Login required' }, { status: 401 })
    }
    const addresses = await listUserAddresses(user.user_id)
    return NextResponse.json({ addresses })
  } catch {
    return NextResponse.json({ error: 'Failed to load addresses' }, { status: 500 })
  }
}

export async function POST(request) {
  try {
    const user = getUserFromRequest(request)
    if (!user?.user_id) {
      return NextResponse.json({ error: 'Login required' }, { status: 401 })
    }
    const body = await request.json()
    const address = await createAddress(user.user_id, body)
    return NextResponse.json({ address }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Failed to save address' }, { status: 500 })
  }
}

export async function PUT(request) {
  try {
    const user = getUserFromRequest(request)
    if (!user?.user_id) {
      return NextResponse.json({ error: 'Login required' }, { status: 401 })
    }
    const body = await request.json()
    const { id, ...fields } = body
    if (!id) return NextResponse.json({ error: 'Address ID required' }, { status: 400 })
    const address = await updateAddress(id, user.user_id, fields)
    if (!address) return NextResponse.json({ error: 'Address not found' }, { status: 404 })
    return NextResponse.json({ address })
  } catch {
    return NextResponse.json({ error: 'Failed to update address' }, { status: 500 })
  }
}

export async function DELETE(request) {
  try {
    const user = getUserFromRequest(request)
    if (!user?.user_id) {
      return NextResponse.json({ error: 'Login required' }, { status: 401 })
    }
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'Address ID required' }, { status: 400 })
    const deleted = await deleteAddress(id, user.user_id)
    if (!deleted) return NextResponse.json({ error: 'Address not found' }, { status: 404 })
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Failed to delete address' }, { status: 500 })
  }
}
