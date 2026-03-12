import { NextResponse } from 'next/server'
import { getAdminFromRequest } from '@/lib/auth'
import { getAdminDashboardMetrics } from '@/lib/services/dashboardService'

export async function GET(request) {
  const admin = getAdminFromRequest(request)
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const metrics = await getAdminDashboardMetrics()
    return NextResponse.json(metrics)
  } catch (error) {
    console.error('Admin dashboard metrics failed:', error)
    return NextResponse.json({ error: 'Failed to load dashboard metrics' }, { status: 500 })
  }
}

