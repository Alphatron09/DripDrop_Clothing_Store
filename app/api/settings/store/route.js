import { NextResponse } from 'next/server'
import { PUBLIC_API_CACHE_CONTROL } from '@/lib/constants/cache'
import { getStoreSettings } from '@/lib/data/adminSettings'

export async function GET() {
  try {
    const settings = await getStoreSettings()
    return NextResponse.json({ settings }, {
      headers: {
        'Cache-Control': PUBLIC_API_CACHE_CONTROL,
      },
    })
  } catch (error) {
    console.error('Public store settings error:', error)
    return NextResponse.json({ error: 'Failed to load store settings' }, { status: 500 })
  }
}
