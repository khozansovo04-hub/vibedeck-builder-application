'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

type AuthUser = { id: string; email: string; plan: string }
type StoredAccount = { id: string; email: string; salt: string; passwordHash: string }
type AuthContextValue = {
  user: AuthUser | null
  initialized: boolean
  refresh: () => Promise<void>
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
}

const ACCOUNTS_KEY = 'vibedeck:local:accounts'
const SESSION_KEY = 'vibedeck:local:session'
const PBKDF2_ITERATIONS = 210_000

const AuthContext = createContext<AuthContextValue | null>(null)

function readSession(): AuthUser | null {
  try {
    const value = localStorage.getItem(SESSION_KEY)
    if (!value) return null
    const session = JSON.parse(value) as AuthUser
    return typeof session.id === 'string' && typeof session.email === 'string'
      ? { id: session.id, email: session.email, plan: 'free' }
      : null
  } catch {
    return null
  }
}

function readAccounts(): StoredAccount[] {
  const value = localStorage.getItem(ACCOUNTS_KEY)
  if (!value) return []
  const accounts = JSON.parse(value) as unknown
  if (!Array.isArray(accounts)) throw new Error('Saved local accounts could not be read.')
  return accounts as StoredAccount[]
}

function bytesToHex(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

async function hashPassword(password: string, salt: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: new TextEncoder().encode(salt), iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' }, key, 256)
  return bytesToHex(new Uint8Array(bits))
}

function localSession(user: StoredAccount): AuthUser {
  return { id: user.id, email: user.email, plan: 'free' }
}

export function AuthProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [initialized, setInitialized] = useState(false)

  const refresh = useCallback(async () => {
    setUser(readSession())
    setInitialized(true)
  }, [])

  const signUp = useCallback(async (email: string, password: string) => {
    const normalizedEmail = email.trim().toLowerCase()
    if (!normalizedEmail || !normalizedEmail.includes('@')) throw new Error('Enter a valid email address.')
    if (password.length < 12) throw new Error('Choose a password with at least 12 characters.')

    const accounts = readAccounts()
    if (accounts.some((account) => account.email === normalizedEmail)) throw new Error('An account with this email already exists in this browser.')

    const salt = bytesToHex(crypto.getRandomValues(new Uint8Array(16)))
    const account: StoredAccount = {
      id: crypto.randomUUID(),
      email: normalizedEmail,
      salt,
      passwordHash: await hashPassword(password, salt),
    }
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify([...accounts, account]))
    const nextUser = localSession(account)
    localStorage.setItem(SESSION_KEY, JSON.stringify(nextUser))
    setUser(nextUser)
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    const normalizedEmail = email.trim().toLowerCase()
    const account = readAccounts().find((entry) => entry.email === normalizedEmail)
    if (!account || await hashPassword(password, account.salt) !== account.passwordHash) {
      throw new Error('Email or password is incorrect.')
    }
    const nextUser = localSession(account)
    localStorage.setItem(SESSION_KEY, JSON.stringify(nextUser))
    setUser(nextUser)
  }, [])

  const signOut = useCallback(async () => {
    localStorage.removeItem(SESSION_KEY)
    setUser(null)
  }, [])

  useEffect(() => {
    void refresh()
    const syncSession = (event: StorageEvent) => {
      if (event.key === SESSION_KEY || event.key === null) setUser(readSession())
    }
    window.addEventListener('storage', syncSession)
    return () => window.removeEventListener('storage', syncSession)
  }, [refresh])

  const value = useMemo(() => ({ user, initialized, refresh, signIn, signUp, signOut }), [user, initialized, refresh, signIn, signUp, signOut])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider.')
  return context
}
