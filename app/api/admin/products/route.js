import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { getAdminFromRequest } from '@/lib/auth'
import { createProduct, listAdminProducts } from '@/lib/data/admin'

export async function GET(request) {
  const admin = getAdminFromRequest(request)
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const products = await listAdminProducts()
  return NextResponse.json({ products })
}

export async function POST(request) {
  const admin = getAdminFromRequest(request)
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const payload = await request.json()
    const id = await createProduct(payload)
    revalidatePath('/')
    revalidatePath('/shop')
    revalidatePath('/latest')
    revalidatePath('/lookbook')
    revalidatePath('/product/[slug]', 'page')
    return NextResponse.json({ success: true, id }, { status: 201 })
  } catch (err) {
    console.error('Create product error', err)
    return NextResponse.json({ error: 'Failed to create product' }, { status: 500 })
  }
}
