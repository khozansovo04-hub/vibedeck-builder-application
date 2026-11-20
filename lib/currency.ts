export type DeckCurrency = 'USD' | 'ZAR' | 'GBP' | 'EUR'

export const deckCurrencies: DeckCurrency[] = ['USD', 'ZAR', 'GBP', 'EUR']

const usdRates: Record<DeckCurrency, number> = { USD: 1, ZAR: 18.2, GBP: 0.79, EUR: 0.92 }
const currencyLocale: Record<DeckCurrency, string> = { USD: 'en-US', ZAR: 'en-ZA', GBP: 'en-GB', EUR: 'de-DE' }

export function formatDeckPrice(value: number, currency: DeckCurrency = 'USD') {
  return new Intl.NumberFormat(currencyLocale[currency], { style: 'currency', currency, maximumFractionDigits: 0 }).format(Math.round(value * usdRates[currency]))
}
