import { NextResponse } from 'next/server'
import { PUBLIC_API_CACHE_CONTROL } from '@/lib/constants/cache'
import { listBrands } from '@/lib/data/catalog'

export async function GET() {
  const brands = await listBrands()
  return NextResponse.json({ brands }, {
    headers: {
      'Cache-Control': PUBLIC_API_CACHE_CONTROL,
    },
  })
}
