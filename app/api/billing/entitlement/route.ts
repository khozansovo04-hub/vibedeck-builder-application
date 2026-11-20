import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ plan: null }, { status: 401 })

  const { data, error } = await supabase
    .from('vibedeck_subscriptions')
    .select('plan, status, current_period_end')
    .eq('user_id', user.id)
    .maybeSingle()

  if (error) return NextResponse.json({ error: 'Could not load subscription status.' }, { status: 500 })
  return NextResponse.json({
    plan: data?.status === 'active' ? data.plan : null,
    status: data?.status ?? null,
    currentPeriodEnd: data?.current_period_end ?? null,
  })
}
