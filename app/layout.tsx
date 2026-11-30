import { Analytics } from '@vercel/analytics/next'
import { AuthProvider } from '@/components/auth-provider'
import type { Metadata, Viewport } from 'next'
import './globals.css'
import './magazine.css'

export const metadata: Metadata = {
  title: 'VibeDeck — Your work, in its best light',
  description: 'Create interactive creator media kits and digital magazines, share one polished link, and know when brands open it.',
  generator: 'v0.app',
  icons: {
    icon: [
      { url: '/icon-light-32x32.png', media: '(prefers-color-scheme: light)' },
      { url: '/icon-dark-32x32.png', media: '(prefers-color-scheme: dark)' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = { colorScheme: 'light', themeColor: '#faf8f5' }

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" data-scroll-behavior="smooth"><body className="antialiased"><AuthProvider>{children}</AuthProvider>{process.env.NODE_ENV === 'production' && <Analytics />}</body></html>
}
