import bcrypt from 'bcryptjs'
import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { clearAuthAttempts, isAuthRateLimited, recordAuthAttempt } from '@/lib/auth/rate-limit'
import { isSameOriginRequest, issueSession, setSessionCookie } from '@/lib/auth/session'

const DUMMY_PASSWORD_HASH = '$2b$12$o1LXbzdsu9RawhDjsA7CouxO1kpLXMt3wqEcZFxRv3CGcNygd146y'

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: 'Request rejected.' }, { status: 403 })

  const rawBody = await request.text()
  if (Buffer.byteLength(rawBody, 'utf8') > 10_000) return NextResponse.json({ error: 'Request too large.' }, { status: 413 })
  const body = await Promise.resolve().then(() => JSON.parse(rawBody)).catch(() => null) as { email?: unknown; password?: unknown } | null
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body?.password === 'string' ? body.password : ''
  if (!email || email.length > 254 || !password || Buffer.byteLength(password, 'utf8') > 72) {
    return NextResponse.json({ error: 'Enter a valid email and password.' }, { status: 400 })
  }

  try {
    if (await isAuthRateLimited(request, 'login', email)) {
      return NextResponse.json({ error: 'Too many attempts. Please try again in 15 minutes.' }, { status: 429 })
    }

    const { data: user, error } = await supabaseAdmin
      .from('vibedeck_users')
      .select('id, email, password_hash, plan')
      .eq('email', email)
      .maybeSingle()
    if (error) throw error
    const passwordIsValid = await bcrypt.compare(password, user?.password_hash ?? DUMMY_PASSWORD_HASH)

    if (!user || !passwordIsValid) {
      await recordAuthAttempt(request, 'login', email)
      if (await isAuthRateLimited(request, 'login', email)) {
        return NextResponse.json({ error: 'Too many attempts. Please try again in 15 minutes.' }, { status: 429 })
      }
      return NextResponse.json({ error: 'Email or password is incorrect.' }, { status: 401 })
    }

    await clearAuthAttempts(request, 'login', email)
    const response = NextResponse.json({ user: { id: user.id, email: user.email, plan: user.plan } }, { headers: { 'Cache-Control': 'no-store' } })
    setSessionCookie(response, await issueSession(user.id))
    return response
  } catch (err) {
    console.error('[v0] Login request failed', err)
    return NextResponse.json({ error: 'We could not sign you in right now. Please try again.' }, { status: 503 })
  }
}
