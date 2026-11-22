'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef } from 'react'
import useSWR from 'swr'

type AuthUser = { id: string; email: string; plan: string }
type SessionResponse = { user: AuthUser | null }
type AuthContextValue = {
  user: AuthUser | null
  initialized: boolean
  refresh: () => Promise<void>
  broadcastChange: () => void
}

const AUTH_CHANNEL = 'vibedeck-auth-sync'
const AUTH_SYNC_MESSAGE = 'AUTH_SESSION_CHANGED'
const AUTH_ENDPOINT = '/api/auth/me'

async function fetchSession(url: string): Promise<SessionResponse> {
  const response = await fetch(url, { cache: 'no-store', credentials: 'same-origin' })
  if (response.status === 401) return { user: null }
  if (!response.ok) throw new Error('Could not load the current session.')
  return response.json() as Promise<SessionResponse>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const { data, isLoading, mutate } = useSWR<SessionResponse>(AUTH_ENDPOINT, fetchSession, {
    revalidateOnFocus: true,
    revalidateOnReconnect: true,
    shouldRetryOnError: false,
  })
  const channelRef = useRef<BroadcastChannel | null>(null)

  const refresh = useCallback(async () => {
    try {
      const next = await fetchSession(AUTH_ENDPOINT)
      await mutate(next, { revalidate: false })
    } catch {
    }
  }, [mutate])

  const broadcastChange = useCallback(() => {
    channelRef.current?.postMessage({ type: AUTH_SYNC_MESSAGE })
  }, [])

  useEffect(() => {
    if (!('BroadcastChannel' in window)) return
    try {
      const channel = new BroadcastChannel(AUTH_CHANNEL)
      channelRef.current = channel
      channel.onmessage = (event: MessageEvent<{ type?: string }>) => {
        if (event.data?.type === AUTH_SYNC_MESSAGE) void refresh()
      }
      return () => {
        channel.close()
        channelRef.current = null
      }
    } catch {
      channelRef.current = null
    }
  }, [refresh])

  const value = useMemo(() => ({
    user: data?.user ?? null,
    initialized: !isLoading,
    refresh,
    broadcastChange,
  }), [data?.user, isLoading, refresh, broadcastChange])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider.')
  return context
}
