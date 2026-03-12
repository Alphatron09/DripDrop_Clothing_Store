import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { getAdminFromRequest } from '@/lib/auth'
import { getStoreSettings, saveStoreSettings } from '@/lib/data/adminSettings'

export async function GET(request) {
  const admin = getAdminFromRequest(request)
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const settings = await getStoreSettings()
    return NextResponse.json({ settings })
  } catch (error) {
    console.error('Load store settings failed:', error)
    return NextResponse.json({ error: 'Failed to load settings' }, { status: 500 })
  }
}

export async function PUT(request) {
  const admin = getAdminFromRequest(request)
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const payload = await request.json()
    const settings = await saveStoreSettings(payload)
    revalidatePath('/')
    revalidatePath('/returns')
    return NextResponse.json({ success: true, settings })
  } catch (error) {
    console.error('Save store settings failed:', error)
    return NextResponse.json({ error: 'Failed to save settings' }, { status: 500 })
  }
}
