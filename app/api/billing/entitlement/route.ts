import { NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth/session'

export async function GET() {
  try {
    const user = await getSessionUser()
    if (!user) return NextResponse.json({ plan: null }, { status: 401, headers: { 'Cache-Control': 'no-store' } })
    const paidPlan = user.plan === 'pro' || user.plan === 'agency' ? user.plan : null
    return NextResponse.json({ plan: paidPlan, status: paidPlan ? 'active' : null }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json({ error: 'Could not load subscription status.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
  }
}
