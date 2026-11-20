'use client'

import { deckCurrencies, type DeckCurrency } from '@/lib/currency'

export default function CurrencySwitcher({ value, onChange, label = 'Display rates in' }: { value: DeckCurrency; onChange: (currency: DeckCurrency) => void; label?: string }) {
  return <div className="currency-switcher" role="group" aria-label={label}>
    {deckCurrencies.map((currency) => <button key={currency} type="button" aria-pressed={value === currency} className={value === currency ? 'active' : ''} onClick={() => onChange(currency)}>{currency}</button>)}
  </div>
}
