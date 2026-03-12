import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { getAdminFromRequest } from '@/lib/auth'
import { getHomeSections, saveHomeSections } from '@/lib/data/site'

const createEmptySlot = (slot) => ({
  slot,
  productId: null,
  imageUrl: '',
  tagline: '',
  title: '',
  subtitle: '',
  buttonText: '',
  buttonLink: '',
  isActive: true,
})

const normalizeHeroSlots = (payload) => {
  const incomingHero = Array.isArray(payload?.hero) ? payload.hero : []

  return [1, 2].map((slot) => {
    const input = incomingHero.find((item) => Number(item?.slot) === slot) || {}
    return {
      ...createEmptySlot(slot),
      imageUrl: String(input?.imageUrl || '').trim(),
      tagline: String(input?.tagline || '').trim(),
      title: String(input?.title || '').trim(),
      subtitle: String(input?.subtitle || '').trim(),
      buttonText: String(input?.buttonText || '').trim(),
      buttonLink: String(input?.buttonLink || '').trim(),
      isActive: input?.isActive !== false,
    }
  })
}

export async function GET(request) {
  const admin = getAdminFromRequest(request)
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const sections = await getHomeSections()
    return NextResponse.json({ hero: sections.hero || [] })
  } catch (error) {
    console.error('Load homepage featured products failed:', error)
    return NextResponse.json({ error: 'Failed to load homepage featured products' }, { status: 500 })
  }
}

export async function PUT(request) {
  const admin = getAdminFromRequest(request)
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const payload = await request.json()
    const currentSections = await getHomeSections()
    const sections = await saveHomeSections({
      ...currentSections,
      hero: normalizeHeroSlots(payload),
    })

    revalidatePath('/')
    return NextResponse.json({ success: true, hero: sections.hero || [] })
  } catch (error) {
    console.error('Save homepage featured products failed:', error)
    return NextResponse.json({ error: 'Failed to save homepage featured products' }, { status: 500 })
  }
}
