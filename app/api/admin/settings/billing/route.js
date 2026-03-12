import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { getAdminFromRequest } from '@/lib/auth'
import { getBillingSettings, saveBillingSettings } from '@/lib/data/site'

export async function GET(request) {
  const admin = getAdminFromRequest(request)
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const settings = await getBillingSettings()
    return NextResponse.json({ settings })
  } catch (err) {
    console.error('Fetch billing settings error', err)
    return NextResponse.json({ error: 'Failed to load billing settings' }, { status: 500 })
  }
}

export async function PUT(request) {
  const admin = getAdminFromRequest(request)
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const payload = await request.json()
    const settings = await saveBillingSettings(payload)
    revalidatePath('/checkout')
    return NextResponse.json({ success: true, settings })
  } catch (err) {
    console.error('Save billing settings error', err)
    return NextResponse.json({ error: 'Failed to save billing settings' }, { status: 500 })
  }
}
