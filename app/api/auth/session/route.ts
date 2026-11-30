import { NextResponse } from 'next/server'
import { FirebaseTokenError, verifyFirebaseIdToken } from '@/lib/auth/firebase-token'
import { isSameOriginRequest, issueSession, setSessionCookie } from '@/lib/auth/session'
import { supabaseAdmin } from '@/lib/supabase/admin'

export const runtime = 'nodejs'

async function getOrCreateUser(firebaseUid: string, email: string) {
  const { data: linkedUser, error: linkedError } = await supabaseAdmin
    .from('vibedeck_users')
    .select('id, email, plan, firebase_uid')
    .eq('firebase_uid', firebaseUid)
    .maybeSingle()

  if (linkedError) throw linkedError
  if (linkedUser) {
    if (linkedUser.email === email) return linkedUser

    const { data: updatedUser, error } = await supabaseAdmin
      .from('vibedeck_users')
      .update({ email })
      .eq('id', linkedUser.id)
      .select('id, email, plan, firebase_uid')
      .single()
    if (error) throw error
    return updatedUser
  }

  const { data: emailUser, error: emailError } = await supabaseAdmin
    .from('vibedeck_users')
    .select('id, email, plan, firebase_uid')
    .eq('email', email)
    .maybeSingle()

  if (emailError) throw emailError
  if (emailUser) {
    const { data: linkedEmailUser, error } = await supabaseAdmin
      .from('vibedeck_users')
      .update({ firebase_uid: firebaseUid, password_hash: null })
      .eq('id', emailUser.id)
      .select('id, email, plan, firebase_uid')
      .single()
    if (error) throw error
    return linkedEmailUser
  }

  const { data: createdUser, error } = await supabaseAdmin
    .from('vibedeck_users')
    .insert({ email, firebase_uid: firebaseUid, password_hash: null })
    .select('id, email, plan, firebase_uid')
    .single()

  if (error) {
    if (error.code === '23505') {
      const { data: racedUser, error: racedError } = await supabaseAdmin
        .from('vibedeck_users')
        .select('id, email, plan, firebase_uid')
        .eq('firebase_uid', firebaseUid)
        .maybeSingle()
      if (!racedError && racedUser) return racedUser
    }
    throw error
  }

  return createdUser
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: 'Request rejected.' }, { status: 403 })

  const rawBody = await request.text()
  if (Buffer.byteLength(rawBody, 'utf8') > 16_384) return NextResponse.json({ error: 'Request too large.' }, { status: 413 })

  const body = await Promise.resolve().then(() => JSON.parse(rawBody)).catch(() => null) as { idToken?: unknown } | null
  if (typeof body?.idToken !== 'string' || body.idToken.length < 100 || body.idToken.length > 12_000) {
    return NextResponse.json({ error: 'A valid Firebase identity token is required.' }, { status: 400 })
  }

  try {
    const identity = await verifyFirebaseIdToken(body.idToken)
    const user = await getOrCreateUser(identity.uid, identity.email)
    const response = NextResponse.json({ user: { id: user.id, email: user.email, plan: user.plan } }, {
      headers: { 'Cache-Control': 'no-store' },
    })
    setSessionCookie(response, await issueSession(user.id))
    return response
  } catch (error) {
    if (error instanceof FirebaseTokenError) {
      return NextResponse.json({ error: 'Your sign-in could not be verified. Please sign in again.' }, { status: 401 })
    }
    console.error('[auth] Firebase session exchange failed')
    return NextResponse.json({ error: 'We could not start your session. Please try again.' }, { status: 503 })
  }
}
