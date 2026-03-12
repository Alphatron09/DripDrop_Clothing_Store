import { NextResponse } from 'next/server'
import { getProductBySlug } from '@/lib/data/catalog'

export async function GET(request, { params }) {
  const { slug } = params
  const product = await getProductBySlug(slug)
  if (!product) {
    return NextResponse.json({ error: 'Product not found' }, { status: 404 })
  }
  return NextResponse.json({ product })
}
