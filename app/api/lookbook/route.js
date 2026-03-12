import { NextResponse } from 'next/server'
import { PUBLIC_API_CACHE_CONTROL } from '@/lib/constants/cache'
import { listProducts } from '@/lib/data/catalog'

export async function GET() {
  const data = await listProducts({ sort: 'newest', limit: 12, page: 1 })
  return NextResponse.json({ items: data.products || [] }, {
    headers: {
      'Cache-Control': PUBLIC_API_CACHE_CONTROL,
    },
  })
}
