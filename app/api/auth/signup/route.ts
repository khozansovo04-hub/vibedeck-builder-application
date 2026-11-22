import bcrypt from 'bcryptjs'
import { NextResponse } from 'next/server'
import { dbQuery } from '@/lib/db'
import { isAuthRateLimited, recordAuthAttempt } from '@/lib/auth/rate-limit'
import { isSameOriginRequest, issueSession, setSessionCookie, type SessionUser } from '@/lib/auth/session'

function validEmail(email: string) {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: 'Request rejected.' }, { status: 403 })

  const rawBody = await request.text()
  if (Buffer.byteLength(rawBody, 'utf8') > 10_000) return NextResponse.json({ error: 'Request too large.' }, { status: 413 })
  const body = await Promise.resolve().then(() => JSON.parse(rawBody)).catch(() => null) as { email?: unknown; password?: unknown } | null
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body?.password === 'string' ? body.password : ''
  const passwordBytes = Buffer.byteLength(password, 'utf8')

  if (!validEmail(email) || Array.from(password).length < 12 || passwordBytes > 72) {
    return NextResponse.json({ error: 'Use a valid email and a password between 12 and 72 UTF-8 bytes.' }, { status: 400 })
  }

  try {
    if (await isAuthRateLimited(request, 'signup', email)) {
      return NextResponse.json({ error: 'Too many attempts. Please try again in 15 minutes.' }, { status: 429 })
    }
    await recordAuthAttempt(request, 'signup', email)
    if (await isAuthRateLimited(request, 'signup', email)) {
      return NextResponse.json({ error: 'Too many attempts. Please try again in 15 minutes.' }, { status: 429 })
    }

    const passwordHash = await bcrypt.hash(password, 12)
    const result = await dbQuery<SessionUser>(
      `insert into public.vibedeck_users (email, password_hash)
       values ($1, $2)
       returning id, email, plan`,
      [email, passwordHash],
    )
    const user = result.rows[0]
    const response = NextResponse.json({ user }, { status: 201, headers: { 'Cache-Control': 'no-store' } })
    setSessionCookie(response, await issueSession(user.id))
    return response
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === '23505') {
      return NextResponse.json({ error: 'An account may already exist for that email. Try signing in.' }, { status: 409 })
    }
    return NextResponse.json({ error: 'We could not create your account right now. Please try again.' }, { status: 503 })
  }
}
