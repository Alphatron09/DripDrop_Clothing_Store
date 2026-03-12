import { NextResponse } from 'next/server'

const cache = new Map()
const CACHE_TTL = 24 * 60 * 60 * 1000 // 24 hours

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const pincode = searchParams.get('pincode')

    if (!pincode || !/^\d{6}$/.test(pincode)) {
      return NextResponse.json({ valid: false, error: 'Enter a valid 6-digit pincode' }, { status: 400 })
    }

    // Check cache
    const cached = cache.get(pincode)
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return NextResponse.json(cached.data)
    }

    const res = await fetch(`https://api.postalpincode.in/pincode/${pincode}`, {
      signal: AbortSignal.timeout(5000),
    })
    const data = await res.json()

    if (!Array.isArray(data) || !data[0]) {
      return NextResponse.json({ valid: false, error: 'Could not verify pincode' })
    }

    const result = data[0]
    if (result.Status !== 'Success' || !Array.isArray(result.PostOffice) || !result.PostOffice.length) {
      return NextResponse.json({ valid: false, error: 'Invalid pincode or not serviceable' })
    }

    const postOffice = result.PostOffice[0]
    const response = {
      valid: true,
      city: postOffice.District || postOffice.Division || '',
      state: postOffice.State || '',
      country: postOffice.Country || 'India',
      postOffices: result.PostOffice.map((po) => po.Name).slice(0, 5),
    }

    cache.set(pincode, { data: response, timestamp: Date.now() })

    // Prune old cache entries
    if (cache.size > 500) {
      const now = Date.now()
      for (const [key, val] of cache) {
        if (now - val.timestamp > CACHE_TTL) cache.delete(key)
      }
    }

    return NextResponse.json(response)
  } catch {
    return NextResponse.json({ valid: false, error: 'Pincode verification service unavailable' }, { status: 503 })
  }
}
