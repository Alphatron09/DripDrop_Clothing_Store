import { NextResponse } from 'next/server'
import { getUserFromRequest } from '@/lib/auth'
import { getUserProfileById } from '@/lib/data/users'

export async function GET(request) {
  const authUser = getUserFromRequest(request)
  if (!authUser) {
    return NextResponse.json({ authenticated: false }, { status: 401 })
  }

  try {
    const profile = await getUserProfileById(authUser.user_id)
    return NextResponse.json({
      authenticated: true,
      user: profile || {
        id: authUser.user_id,
        email: authUser.email,
        role: authUser.role,
        name: '',
        firstName: '',
        lastName: '',
        phone: '',
        isActive: true,
      },
    })
  } catch (error) {
    console.error('Session lookup failed:', error)
    return NextResponse.json({ error: 'Unable to load session' }, { status: 500 })
  }
}
