import { NextResponse } from 'next/server'
import { PUBLIC_API_CACHE_CONTROL } from '@/lib/constants/cache'
import { getBillingSettings } from '@/lib/data/site'

export async function GET() {
  try {
    const settings = await getBillingSettings()
    return NextResponse.json({ settings }, {
      headers: {
        'Cache-Control': PUBLIC_API_CACHE_CONTROL,
      },
    })
  } catch (err) {
    console.error('Public billing settings error', err)
    return NextResponse.json({ error: 'Failed to load billing settings' }, { status: 500 })
  }
}
