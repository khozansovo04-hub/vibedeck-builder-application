'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronDown, LogOut, Trash2, UserRound } from 'lucide-react'
import { useAuth } from '@/components/auth-provider'

export default function DashboardUserMenu({ onUpgrade }: { onUpgrade: () => void }) {
  const router = useRouter()
  const containerRef = useRef<HTMLDivElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const dialogCloseRef = useRef<HTMLButtonElement>(null)
  const { user, firebaseUser, signOut, deleteAccount } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const needsPassword = firebaseUser?.providerData.some((provider) => provider.providerId === 'password') ?? false

  useEffect(() => {
    if (!menuOpen) return
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('pointerdown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [menuOpen])

  useEffect(() => {
    if (!deleteOpen) return
    ;(passwordRef.current ?? dialogCloseRef.current)?.focus()
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) setDeleteOpen(false)
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [deleteOpen, busy])

  const handleSignOut = async () => {
    setBusy(true)
    try {
      await signOut()
      router.replace('/')
      router.refresh()
    } finally {
      setBusy(false)
      setMenuOpen(false)
    }
  }

  const handleDelete = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await deleteAccount(needsPassword ? password : undefined)
      setDeleteOpen(false)
      router.replace('/')
      router.refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'We could not delete your account. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  if (!user) return null

  return <div className="dashboard-user-menu" ref={containerRef}>
    <button type="button" className="dashboard-user-trigger" aria-haspopup="menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
      <UserRound size={14} aria-hidden="true" /><span>{user.email}</span><ChevronDown size={13} aria-hidden="true" />
    </button>
    {menuOpen && <div className="dashboard-user-dropdown" role="menu" aria-label="Account menu">
      <p className="dashboard-user-dropdown-email">Signed in as <strong>{user.email}</strong></p>
      <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); onUpgrade() }}><UserRound size={14} aria-hidden="true" /> Billing &amp; plans</button>
      <button type="button" role="menuitem" onClick={() => void handleSignOut()} disabled={busy}><LogOut size={14} aria-hidden="true" /> Sign out</button>
      <button type="button" role="menuitem" className="dashboard-user-delete" onClick={() => { setMenuOpen(false); setDeleteOpen(true); setError('') }}><Trash2 size={14} aria-hidden="true" /> Delete account</button>
    </div>}
    {deleteOpen && <div className="inquiry-overlay account-delete-overlay" onClick={(event) => { if (event.target === event.currentTarget && !busy) setDeleteOpen(false) }}>
      <section className="auth-panel account-delete-panel" role="alertdialog" aria-modal="true" aria-labelledby="delete-account-title" aria-describedby="delete-account-description">
        <button ref={dialogCloseRef} type="button" aria-label="Close delete account dialog" onClick={() => setDeleteOpen(false)} className="auth-close" disabled={busy}>×</button>
        <span className="eyebrow">ACCOUNT SETTINGS</span>
        <h2 id="delete-account-title">Delete your account?</h2>
        <p id="delete-account-description">This permanently removes your VibeDeck profile, saved deck, views, and inquiries, and deletes your Firebase sign-in. If you have a paid subscription, cancel it before deleting; account deletion does not cancel billing.</p>
        <form onSubmit={handleDelete}>
          {needsPassword && <label htmlFor="delete-account-password">Current password<input ref={passwordRef} id="delete-account-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>}
          {!needsPassword && <p className="account-delete-reauth">Google may ask you to sign in again to confirm this action.</p>}
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button type="submit" className="account-delete-confirm" disabled={busy}>{busy ? 'Deleting account…' : 'Permanently delete account'}</button>
        </form>
      </section>
    </div>}
  </div>
}
