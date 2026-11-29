import type { Metadata } from 'next'
import AuthPage from '@/components/auth-page'

export const metadata: Metadata = { title: 'Create your free account — VibeDeck', description: 'Create a free VibeDeck account and start building your creator media kit.' }

export default function SignUpPage() {
  return <AuthPage mode="sign-up" />
}
