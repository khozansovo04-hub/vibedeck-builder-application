import type { Metadata } from 'next'
import AuthPage from '@/components/auth-page'

export const metadata: Metadata = { title: 'Log in — VibeDeck', description: 'Log in to your VibeDeck account and continue building your creator media kit.' }

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const query = await searchParams
  return <AuthPage mode="sign-in" notice={query.notice} />
}
