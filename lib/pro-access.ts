import { NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth/session'

export async function requireProAccess() {
  try {
    const user = await getSessionUser()
    if (!user) return NextResponse.json({ error: 'Sign in to use this Pro feature.' }, { status: 401 })
    if (!['pro', 'agency'].includes(user.plan)) {
      return NextResponse.json({ error: 'This feature is available with VibeDeck Pro.' }, { status: 403 })
    }
    return null
  } catch {
    return NextResponse.json({ error: 'We could not verify your Pro access. Please try again.' }, { status: 503 })
  }
}
