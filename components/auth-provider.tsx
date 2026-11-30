'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  onIdTokenChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User as FirebaseUser,
} from 'firebase/auth'
import { getFirebaseAuth } from '@/lib/firebase/client'

type AuthUser = { id: string; email: string; plan: string }
type AuthContextValue = {
  user: AuthUser | null
  firebaseUser: FirebaseUser | null
  initialized: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string) => Promise<void>
  signInWithGoogle: () => Promise<void>
  sendPasswordReset: (email: string) => Promise<void>
  signOut: () => Promise<void>
  deleteAccount: (password?: string) => Promise<void>
}

type SessionPayload = { user?: AuthUser; error?: string }

const AuthContext = createContext<AuthContextValue | null>(null)

function authErrorCode(error: unknown) {
  return typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string'
    ? error.code
    : ''
}

function authErrorMessage(error: unknown, fallback: string) {
  switch (authErrorCode(error)) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email or password is incorrect.'
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.'
    case 'auth/weak-password':
      return 'Choose a password with at least 12 characters.'
    case 'auth/invalid-email':
      return 'Enter a valid email address.'
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a little and try again.'
    case 'auth/network-request-failed':
      return 'We could not reach Firebase. Check your connection and try again.'
    case 'auth/popup-closed-by-user':
      return 'Google sign-in was closed before it finished.'
    case 'auth/account-exists-with-different-credential':
      return 'This email is linked to another sign-in method. Use that method to continue.'
    default:
      return error instanceof Error ? error.message : fallback
  }
}

async function clearServerSession() {
  await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' })
}

export function AuthProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null)
  const [initialized, setInitialized] = useState(false)
  const initializedRef = useRef(false)
  const mountedRef = useRef(false)
  const accountDeletionPendingRef = useRef(false)
  const sessionCacheRef = useRef<{ token: string; user: AuthUser } | null>(null)
  const pendingSessionsRef = useRef(new Map<string, Promise<AuthUser>>())

  const syncServerSession = useCallback(async (currentFirebaseUser: FirebaseUser) => {
    if (!currentFirebaseUser.email || !currentFirebaseUser.emailVerified) {
      throw new Error('Verify your email address before signing in.')
    }

    const idToken = await currentFirebaseUser.getIdToken()
    const cached = sessionCacheRef.current
    if (cached?.token === idToken) return cached.user

    let pending = pendingSessionsRef.current.get(idToken)
    if (!pending) {
      pending = fetch('/api/auth/session', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }).then(async (response) => {
        const payload = await response.json().catch(() => null) as SessionPayload | null
        if (!response.ok || !payload?.user) {
          throw new Error(payload?.error ?? 'We could not start your session. Please try again.')
        }
        sessionCacheRef.current = { token: idToken, user: payload.user }
        return payload.user
      })
      pendingSessionsRef.current.set(idToken, pending)
    }

    try {
      const sessionUser = await pending
      if (mountedRef.current && getFirebaseAuth().currentUser?.uid === currentFirebaseUser.uid) {
        setUser(sessionUser)
      }
      return sessionUser
    } finally {
      if (pendingSessionsRef.current.get(idToken) === pending) pendingSessionsRef.current.delete(idToken)
    }
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    const auth = getFirebaseAuth()
    try {
      const result = await signInWithEmailAndPassword(auth, email.trim(), password)
      if (!result.user.emailVerified) {
        await firebaseSignOut(auth)
        throw new Error('Check your inbox and verify your email before signing in.')
      }
      await syncServerSession(result.user)
    } catch (error) {
      throw new Error(authErrorMessage(error, 'We could not sign you in. Please try again.'))
    }
  }, [syncServerSession])

  const signUp = useCallback(async (email: string, password: string) => {
    if (Array.from(password).length < 12) throw new Error('Choose a password with at least 12 characters.')
    const auth = getFirebaseAuth()
    try {
      const result = await createUserWithEmailAndPassword(auth, email.trim(), password)
      try {
        await sendEmailVerification(result.user)
      } catch (error) {
        await deleteUser(result.user).catch(() => undefined)
        await firebaseSignOut(auth).catch(() => undefined)
        throw error
      }
      await firebaseSignOut(auth)
      sessionCacheRef.current = null
      await clearServerSession().catch(() => undefined)
    } catch (error) {
      throw new Error(authErrorMessage(error, 'We could not create your account. Please try again.'))
    }
  }, [])

  const signInWithGoogle = useCallback(async () => {
    const auth = getFirebaseAuth()
    try {
      const result = await signInWithPopup(auth, new GoogleAuthProvider())
      await syncServerSession(result.user)
    } catch (error) {
      throw new Error(authErrorMessage(error, 'We could not sign in with Google. Please try again.'))
    }
  }, [syncServerSession])

  const sendPasswordReset = useCallback(async (email: string) => {
    try {
      await sendPasswordResetEmail(getFirebaseAuth(), email.trim())
    } catch (error) {
      const code = authErrorCode(error)
      if (code === 'auth/invalid-email') throw new Error('Enter a valid email address first.')
      if (code === 'auth/user-not-found' || code === 'auth/invalid-credential') return
      throw new Error(authErrorMessage(error, 'We could not send a reset email. Please try again.'))
    }
  }, [])

  const signOut = useCallback(async () => {
    const auth = getFirebaseAuth()
    await firebaseSignOut(auth)
    sessionCacheRef.current = null
    await clearServerSession().catch(() => undefined)
    setFirebaseUser(null)
    setUser(null)
  }, [])

  const deleteAccount = useCallback(async (password?: string) => {
    const auth = getFirebaseAuth()
    const currentFirebaseUser = auth.currentUser
    if (!currentFirebaseUser) throw new Error('Sign in again before deleting your account.')

    const passwordProvider = currentFirebaseUser.providerData.some((provider) => provider.providerId === 'password')
    const googleProvider = currentFirebaseUser.providerData.some((provider) => provider.providerId === 'google.com')
    accountDeletionPendingRef.current = true
    let firebaseAccountDeleted = false

    try {
      if (passwordProvider && password) {
        if (!currentFirebaseUser.email) throw new Error('Your account does not have an email address to verify.')
        await reauthenticateWithCredential(currentFirebaseUser, EmailAuthProvider.credential(currentFirebaseUser.email, password))
      }

      try {
        await deleteUser(currentFirebaseUser)
      } catch (error) {
        if (authErrorCode(error) !== 'auth/requires-recent-login') throw error
        if (passwordProvider && !password) throw new Error('Enter your current password to confirm account deletion.')
        if (googleProvider) await reauthenticateWithPopup(currentFirebaseUser, new GoogleAuthProvider())
        else if (!passwordProvider) throw new Error('Sign in again before deleting your account.')
        await deleteUser(currentFirebaseUser)
      }
      firebaseAccountDeleted = true

      const response = await fetch('/api/auth/account', {
        method: 'DELETE',
        credentials: 'same-origin',
        cache: 'no-store',
      })
      const payload = await response.json().catch(() => null) as { error?: string } | null
      if (!response.ok) throw new Error(payload?.error ?? 'Your Firebase account was deleted, but we could not remove its VibeDeck data.')

      sessionCacheRef.current = null
      setFirebaseUser(null)
      setUser(null)
    } catch (error) {
      if (firebaseAccountDeleted) {
        sessionCacheRef.current = null
        await clearServerSession().catch(() => undefined)
      }
      throw new Error(authErrorMessage(error, 'We could not delete your account. Please try again.'))
    } finally {
      accountDeletionPendingRef.current = false
    }
  }, [])

  useEffect(() => {
    mountedRef.current = true
    const auth = getFirebaseAuth()
    const unsubscribeAuth = onAuthStateChanged(auth, async (currentFirebaseUser) => {
      setFirebaseUser(currentFirebaseUser)
      try {
        if (!currentFirebaseUser) {
          sessionCacheRef.current = null
          setUser(null)
          if (!accountDeletionPendingRef.current) await clearServerSession().catch(() => undefined)
          return
        }

        if (!currentFirebaseUser.emailVerified) {
          sessionCacheRef.current = null
          setUser(null)
          await clearServerSession().catch(() => undefined)
          return
        }

        await syncServerSession(currentFirebaseUser)
      } catch {
        sessionCacheRef.current = null
        await clearServerSession().catch(() => undefined)
        if (mountedRef.current) setUser(null)
      } finally {
        if (mountedRef.current) {
          initializedRef.current = true
          setInitialized(true)
        }
      }
    })
    const unsubscribeToken = onIdTokenChanged(auth, (currentFirebaseUser) => {
      if (!initializedRef.current || !currentFirebaseUser?.emailVerified) return
      void syncServerSession(currentFirebaseUser).catch(() => undefined)
    })

    return () => {
      mountedRef.current = false
      unsubscribeAuth()
      unsubscribeToken()
    }
  }, [syncServerSession])

  const value = useMemo(() => ({
    user,
    firebaseUser,
    initialized,
    signIn,
    signUp,
    signInWithGoogle,
    sendPasswordReset,
    signOut,
    deleteAccount,
  }), [user, firebaseUser, initialized, signIn, signUp, signInWithGoogle, sendPasswordReset, signOut, deleteAccount])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider.')
  return context
}
