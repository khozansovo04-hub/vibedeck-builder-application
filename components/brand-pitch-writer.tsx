'use client'

import { useState } from 'react'
import type { Deck } from '@/components/dashboard-studio'
import { Copy, LoaderCircle, Sparkles, X } from 'lucide-react'

type Pitch = { subject: string; email: string; dm: string }

export default function BrandPitchWriter({ deck, deckUrl, isPro, onLocked }: { deck: Deck; deckUrl: string; isPro: boolean; onLocked: () => void }) {
  const [open, setOpen] = useState(false)
  const [brand, setBrand] = useState('')
  const [pitch, setPitch] = useState<Pitch | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState<'email' | 'dm' | null>(null)

  const generate = async () => {
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/brand-pitch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deck, brand, deckUrl }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(typeof result.error === 'string' ? result.error : 'The pitch could not be generated.')
      setPitch(result.pitch as Pitch)
      setCopied(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The pitch could not be generated. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const copy = async (kind: 'email' | 'dm') => {
    if (!pitch) return
    await navigator.clipboard.writeText(kind === 'email' ? `Subject: ${pitch.subject}\n\n${pitch.email}` : pitch.dm)
    setCopied(kind)
  }

  return <>
    <button type="button" className="brand-pitch-launch" onClick={() => isPro ? setOpen(true) : onLocked()}><Sparkles size={14}/> Write Brand Pitch</button>
    {open && <div className="inquiry-overlay pitch-modal-overlay" onClick={(event) => { if (event.target === event.currentTarget && !busy) setOpen(false) }}>
      <section className="brand-pitch-modal" role="dialog" aria-modal="true" aria-labelledby="brand-pitch-title" onKeyDown={(event) => { if (event.key === 'Escape' && !busy) setOpen(false) }}>
        <button type="button" className="brand-pitch-close" aria-label="Close brand pitch writer" onClick={() => setOpen(false)} disabled={busy}><X size={16}/></button>
        <div className="brand-pitch-heading"><span><Sparkles size={13}/> AI BRAND PITCH</span><small>PERSONALIZED · READY TO SEND</small></div>
        <h2 id="brand-pitch-title">Start the conversation</h2>
        <p>Get an on-brand PR email and a shorter Instagram or TikTok DM based on your real deck details. {deckUrl ? 'Your published media-kit link will be included.' : 'Publish your deck to include the live link.'}</p>
        <label htmlFor="pitch-brand">Brand you&apos;re reaching out to<input id="pitch-brand" autoFocus value={brand} maxLength={100} placeholder="e.g. Glossier" onChange={(event) => setBrand(event.target.value)}/></label>
        <button type="button" className="button button-dark" disabled={busy || !brand.trim()} onClick={() => void generate()}>{busy ? <LoaderCircle size={14} className="spin"/> : <Sparkles size={14}/>} {busy ? 'Writing your pitches…' : 'Generate 2 pitch versions'}</button>
        {error && <p role="alert" className="auth-error">{error}</p>}
        {pitch && <div className="brand-pitch-results" aria-live="polite">
          <article><div><strong>PR pitch email</strong><span>Subject: {pitch.subject}</span></div><p>{pitch.email}</p><button type="button" className="pitch-copy-button" onClick={() => void copy('email')}><Copy size={13}/>{copied === 'email' ? 'Copied' : 'Copy email'}</button></article>
          <article><div><strong>Instagram / TikTok DM</strong><span>Short, warm, and ready to send</span></div><p>{pitch.dm}</p><button type="button" className="pitch-copy-button" onClick={() => void copy('dm')}><Copy size={13}/>{copied === 'dm' ? 'Copied' : 'Copy DM'}</button></article>
        </div>}
      </section>
    </div>}
  </>
}
