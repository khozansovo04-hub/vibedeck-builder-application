import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function requireProAccess() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Sign in to use this Pro feature.' }, { status: 401 })
  }

  const { data, error } = await supabase
    .from('vibedeck_subscriptions')
    .select('plan, status')
    .eq('user_id', user.id)
    .maybeSingle()

  if (error) {
    return NextResponse.json({ error: 'We could not verify your Pro access. Please try again.' }, { status: 503 })
  }

  if (data?.status !== 'active' || !['pro', 'agency'].includes(data.plan)) {
    return NextResponse.json({ error: 'This feature is available with VibeDeck Pro.' }, { status: 403 })
  }

  return null
}
