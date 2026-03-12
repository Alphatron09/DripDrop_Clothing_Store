import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { getAdminFromRequest } from '@/lib/auth'
import { deleteProduct, getAdminProduct, updateProduct } from '@/lib/data/admin'

export async function GET(request, { params }) {
  const admin = getAdminFromRequest(request)
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const product = await getAdminProduct(params.id)
  if (!product) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ product })
}

export async function PUT(request, { params }) {
  const admin = getAdminFromRequest(request)
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const payload = await request.json()
    await updateProduct(params.id, payload)
    revalidatePath('/')
    revalidatePath('/shop')
    revalidatePath('/latest')
    revalidatePath('/lookbook')
    revalidatePath('/product/[slug]', 'page')
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('Update product error', err)
    return NextResponse.json({ error: 'Failed to update product' }, { status: 500 })
  }
}

export async function DELETE(request, { params }) {
  const admin = getAdminFromRequest(request)
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    await deleteProduct(params.id)
    revalidatePath('/')
    revalidatePath('/shop')
    revalidatePath('/latest')
    revalidatePath('/lookbook')
    revalidatePath('/product/[slug]', 'page')
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('Delete product error', err)
    return NextResponse.json({ error: 'Failed to delete product' }, { status: 500 })
  }
}
