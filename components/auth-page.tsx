'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { useAuth } from '@/components/auth-provider'

type AuthPageProps = { mode: 'sign-in' | 'sign-up' }

export default function AuthPage({ mode }: AuthPageProps) {
  const router = useRouter()
  const { initialized, user, signIn, signUp } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const isSignUp = mode === 'sign-up'

  useEffect(() => {
    if (initialized && user) router.replace('/dashboard')
  }, [initialized, user, router])

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    if (isSignUp && password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setBusy(true)
    try {
      if (isSignUp) await signUp(email, password)
      else await signIn(email, password)
      router.replace('/dashboard')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'We could not complete that request. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return <main className="local-auth-page">
    <header className="local-auth-header"><Link href="/" className="wordmark"><span className="brand-symbol">v.</span> vibedeck</Link><Link href="/" className="local-auth-home">Back to home</Link></header>
    <section className="local-auth-card" aria-labelledby="local-auth-title">
      <span className="eyebrow">A BETTER FIRST INTRODUCTION</span>
      <h1 id="local-auth-title">{isSignUp ? 'Your next chapter starts here.' : 'Welcome back.'}</h1>
      <p className="local-auth-description">{isSignUp ? 'Create your free account and start building your deck.' : 'Sign in to pick up right where you left off.'}</p>
      <form onSubmit={submit} className="local-auth-form">
        <label htmlFor="local-auth-email">Email address<input id="local-auth-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
        <label htmlFor="local-auth-password">Password<span className="auth-password-control"><input id="local-auth-password" type={showPassword ? 'text' : 'password'} autoComplete={isSignUp ? 'new-password' : 'current-password'} minLength={isSignUp ? 12 : 1} maxLength={72} value={password} onChange={(event) => setPassword(event.target.value)} required /><button type="button" className="auth-password-toggle" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}</button></span>{isSignUp && <small>Use at least 12 characters.</small>}</label>
        {isSignUp && <label htmlFor="local-auth-confirm">Confirm password<span className="auth-password-control"><input id="local-auth-confirm" type={showConfirmPassword ? 'text' : 'password'} autoComplete="new-password" minLength={12} maxLength={72} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required /><button type="button" className="auth-password-toggle" aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'} aria-pressed={showConfirmPassword} onClick={() => setShowConfirmPassword((visible) => !visible)}>{showConfirmPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}</button></span></label>}
        {error && <p className="local-auth-error" role="alert">{error}</p>}
        <button className="button button-dark local-auth-submit" type="submit" disabled={busy || !initialized} aria-busy={busy}>{busy ? 'Please wait…' : isSignUp ? 'Create free account' : 'Log in'}</button>
      </form>
      <p className="local-auth-switch">{isSignUp ? 'Already have an account?' : 'New to VibeDeck?'} <Link href={isSignUp ? '/login' : '/sign-up'}>{isSignUp ? 'Log in' : 'Create your free account'}</Link></p>
      <p className="local-auth-notice">This demo keeps your account in this browser only. It is not secure for production use.</p>
    </section>
  </main>
}
