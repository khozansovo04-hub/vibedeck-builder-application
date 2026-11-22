import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'
import type { NextResponse } from 'next/server'
import { dbQuery } from '@/lib/db'

export const SESSION_COOKIE = 'vibedeck_session'
export const SESSION_DURATION_SECONDS = 30 * 24 * 60 * 60

export type SessionUser = {
  id: string
  email: string
  plan: string
}

function signingKey() {
  const secret = process.env.VIBEDECK_AUTH_SECRET
  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new Error('VIBEDECK_AUTH_SECRET must contain at least 32 bytes.')
  }
  return new TextEncoder().encode(secret)
}

export function issueSession(userId: string) {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer('vibedeck')
    .setAudience('vibedeck-web')
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(signingKey())
}

export function setSessionCookie(response: NextResponse, token: string) {
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_DURATION_SECONDS,
  })
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  })
}

export function isSameOriginRequest(request: Request) {
  const origin = request.headers.get('origin')
  if (!origin) return false
  try {
    const requestUrl = new URL(request.url)
    const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim()
    const host = forwardedHost || request.headers.get('host') || requestUrl.host
    const forwardedProtocol = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim()
    const protocol = forwardedProtocol ? `${forwardedProtocol}:` : requestUrl.protocol
    const originUrl = new URL(origin)
    return originUrl.host === host && originUrl.protocol === protocol
  } catch {
    return false
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE)?.value
  if (!token) return null

  let userId: string
  try {
    const { payload } = await jwtVerify(token, signingKey(), {
      issuer: 'vibedeck',
      audience: 'vibedeck-web',
      algorithms: ['HS256'],
    })
    if (typeof payload.sub !== 'string') return null
    userId = payload.sub
  } catch {
    return null
  }

  const result = await dbQuery<SessionUser>(
    'select id, email, plan from public.vibedeck_users where id = $1 limit 1',
    [userId],
  )
  return result.rows[0] ?? null
}
