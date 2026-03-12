import { NextResponse } from 'next/server'
import { PUBLIC_API_CACHE_CONTROL } from '@/lib/constants/cache'
import { listProducts } from '@/lib/data/catalog'

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const category = searchParams.get('category') || undefined
  const tag = searchParams.get('tag') || undefined
  const brand = searchParams.get('brand') || undefined
  const q = searchParams.get('q') || undefined
  const size = searchParams.get('size') || undefined
  const sort = searchParams.get('sort') || 'newest'
  const minPriceRaw = searchParams.get('minPrice')
  const maxPriceRaw = searchParams.get('maxPrice')
  const newOnly = searchParams.get('new') === '1'
  const trendingOnly = searchParams.get('trending') === '1'
  const latestOnly = searchParams.get('latest') === '1'
  const limit = parseInt(searchParams.get('limit') || '20', 10)
  const page = parseInt(searchParams.get('page') || '1', 10)
  const minPrice = minPriceRaw != null && minPriceRaw !== '' ? Number(minPriceRaw) : undefined
  const maxPrice = maxPriceRaw != null && maxPriceRaw !== '' ? Number(maxPriceRaw) : undefined

  const data = await listProducts({
    q,
    category,
    tag,
    brand,
    size,
    minPrice: Number.isFinite(minPrice) ? minPrice : undefined,
    maxPrice: Number.isFinite(maxPrice) ? maxPrice : undefined,
    newOnly,
    trendingOnly,
    latestOnly,
    limit,
    page,
    sort,
  })

  return NextResponse.json(data, {
    headers: {
      'Cache-Control': PUBLIC_API_CACHE_CONTROL,
    },
  })
}
