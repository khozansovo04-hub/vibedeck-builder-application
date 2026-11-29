'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/components/auth-provider'

export default function DashboardAuthGate({ children }: Readonly<{ children: React.ReactNode }>) {
  const router = useRouter()
  const { user, initialized } = useAuth()

  useEffect(() => {
    if (initialized && !user) router.replace('/login')
  }, [initialized, user, router])

  if (!initialized || !user) {
    return <main className="auth-gate-status" role="status" aria-live="polite">{initialized ? 'Taking you to sign in…' : 'Checking your browser session…'}</main>
  }

  return children
}
