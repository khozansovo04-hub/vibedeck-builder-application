import { NextResponse } from 'next/server'
import { clearSessionCookie, getSessionUser, isSameOriginRequest } from '@/lib/auth/session'
import { supabaseAdmin } from '@/lib/supabase/admin'

export async function DELETE(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: 'Request rejected.' }, { status: 403 })

  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Your session has expired. Sign in again before deleting your account.' }, { status: 401 })

  const { error } = await supabaseAdmin.from('vibedeck_users').delete().eq('id', user.id)
  if (error) {
    console.error('[auth] Account data deletion failed')
    return NextResponse.json({ error: 'Your Firebase account was deleted, but we could not remove its VibeDeck data.' }, { status: 503 })
  }

  const response = NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } })
  clearSessionCookie(response)
  return response
}
