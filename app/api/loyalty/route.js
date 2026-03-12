import { NextResponse } from 'next/server'
import { getUserFromRequest } from '@/lib/auth'
import { getUserPointsBalance, getUserPointsHistory, getTopLoyaltyUsers } from '@/lib/data/loyaltyPoints'

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const mode = searchParams.get('mode')

    // Admin mode: get top loyalty users
    if (mode === 'admin-top') {
      const users = await getTopLoyaltyUsers(20)
      return NextResponse.json({ users })
    }

    // User mode: get own balance and history
    const authUser = getUserFromRequest(request)
    if (!authUser?.user_id) {
      return NextResponse.json({ error: 'Login required' }, { status: 401 })
    }

    const [balance, history] = await Promise.all([
      getUserPointsBalance(authUser.user_id),
      getUserPointsHistory(authUser.user_id),
    ])

    return NextResponse.json({ balance, history })
  } catch (err) {
    return NextResponse.json({ error: 'Failed to load loyalty data' }, { status: 500 })
  }
}
