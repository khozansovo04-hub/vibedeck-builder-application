'use client'

import { useState } from 'react'
import { ArrowRight, LoaderCircle } from 'lucide-react'

type Plan = 'pro' | 'agency'

type CheckoutButtonProps = {
  plan: Plan
  className: string
  label: string
}

export default function CheckoutButton({ plan, className, label }: CheckoutButtonProps) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const beginCheckout = async () => {
    setBusy(true)
    setError('')

    try {
      const response = await fetch('/api/payments/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan }),
      })
      const result = await response.json().catch(() => null) as { checkoutUrl?: string; requiresAuth?: boolean; error?: string } | null

      if (response.status === 401 && result?.requiresAuth) {
        window.location.assign(`/dashboard?purchase=${plan}`)
        return
      }
      if (!response.ok || !result?.checkoutUrl) throw new Error(result?.error || 'Checkout could not be started. Please try again.')

      window.location.assign(result.checkoutUrl)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Checkout could not be started. Please try again.')
      setBusy(false)
    }
  }

  return <div className="checkout-action">
    <button type="button" className={className} onClick={beginCheckout} disabled={busy} aria-busy={busy}>
      {busy ? 'Preparing secure checkout…' : label}
      {busy ? <LoaderCircle size={15} className="spin" aria-hidden="true"/> : <ArrowRight size={15} aria-hidden="true"/>}
    </button>
    {error && <p className="checkout-error" role="alert">{error}</p>}
  </div>
}
