import { NextResponse } from 'next/server'
import { listReviews, createReview, getAverageRating } from '@/lib/data/reviews'
import { getUserFromRequest } from '@/lib/auth'
import { ensureCommerceSchema } from '@/lib/db/commerceSchema'

export async function GET(request) {
  try {
    await ensureCommerceSchema()
    const { searchParams } = new URL(request.url)
    const productId = searchParams.get('productId')

    if (!productId) {
      return NextResponse.json({ error: 'productId is required' }, { status: 400 })
    }

    const [reviews, rating] = await Promise.all([
      listReviews(productId),
      getAverageRating(productId),
    ])

    return NextResponse.json({ reviews, rating })
  } catch (err) {
    console.error('Reviews GET error:', err)
    return NextResponse.json({ error: 'Failed to load reviews' }, { status: 500 })
  }
}

export async function POST(request) {
  try {
    await ensureCommerceSchema()
    const user = getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: 'Login required to submit a review' }, { status: 401 })
    }

    const body = await request.json().catch(() => null)
    const { productId, rating, title, body: reviewBody, reviewerName } = body || {}

    if (!productId) {
      return NextResponse.json({ error: 'Product ID is required' }, { status: 400 })
    }
    if (!rating || rating < 1 || rating > 5) {
      return NextResponse.json({ error: 'Rating must be between 1 and 5' }, { status: 400 })
    }

    const result = await createReview({
      productId,
      userId: user.user_id,
      rating: Math.round(rating),
      title: title || '',
      body: reviewBody || '',
      reviewerName: reviewerName || user.email?.split('@')[0] || 'Anonymous',
    })

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 })
    }

    return NextResponse.json({ success: true, id: result.id })
  } catch (err) {
    console.error('Reviews POST error:', err)
    return NextResponse.json({ error: 'Failed to submit review' }, { status: 500 })
  }
}
