'use client'

import { createClient } from '@/lib/supabase/client'
import type { User } from '@supabase/supabase-js'
import { createContext, useContext, useEffect, useMemo, useState } from 'react'

const AUTH_CHANNEL = 'vibedeck-auth-sync'
const AUTH_STORAGE_KEY = 'vibedeck-auth-sync'
const AUTH_SYNC_MESSAGE = 'AUTH_SESSION_CHANGED'

type AuthContextValue = {
  user: User | null
  initialized: boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const supabase = useMemo(() => createClient(), [])
  const [user, setUser] = useState<User | null>(null)
  const [initialized, setInitialized] = useState(false)

  useEffect(() => {
    let active = true
    let channel: BroadcastChannel | null = null

    const syncSession = () => {
      window.setTimeout(async () => {
        if (!active) return

        try {
          const { data: { session } } = await supabase.auth.getSession()
          if (!active) return
          setUser(session?.user ?? null)
          setInitialized(true)
        } catch {
          if (active) setInitialized(true)
        }
      }, 0)
    }

    const broadcastSessionChange = () => {
      channel?.postMessage({ type: AUTH_SYNC_MESSAGE })
      try {
        window.localStorage.setItem(AUTH_STORAGE_KEY, `${Date.now()}-${Math.random()}`)
      } catch {
        // Storage can be unavailable in restricted browser contexts.
      }
    }

    try {
      if ('BroadcastChannel' in window) {
        channel = new BroadcastChannel(AUTH_CHANNEL)
        channel.onmessage = (event: MessageEvent<{ type?: string }>) => {
          if (event.data?.type === AUTH_SYNC_MESSAGE) syncSession()
        }
      }
    } catch {
      channel = null
    }

    const handleStorage = (event: StorageEvent) => {
      if (event.key === AUTH_STORAGE_KEY) syncSession()
    }
    window.addEventListener('storage', handleStorage)

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null)
      setInitialized(true)
      if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'TOKEN_REFRESHED') {
        broadcastSessionChange()
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
      channel?.close()
      window.removeEventListener('storage', handleStorage)
    }
  }, [supabase])

  const value = useMemo(() => ({ user, initialized }), [user, initialized])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider.')
  return context
}
