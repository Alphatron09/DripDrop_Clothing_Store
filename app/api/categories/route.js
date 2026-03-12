import { NextResponse } from 'next/server'
import { PUBLIC_API_CACHE_CONTROL } from '@/lib/constants/cache'
import { listCategories } from '@/lib/data/catalog'

export async function GET() {
  const categories = await listCategories()
  return NextResponse.json({ categories }, {
    headers: {
      'Cache-Control': PUBLIC_API_CACHE_CONTROL,
    },
  })
}
