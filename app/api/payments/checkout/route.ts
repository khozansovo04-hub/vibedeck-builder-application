import DodoPayments from 'dodopayments'
import { NextResponse } from 'next/server'
import { getSessionUser, isSameOriginRequest } from '@/lib/auth/session'

export const runtime = 'nodejs'

type Plan = 'pro' | 'agency'

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: 'Request rejected.' }, { status: 403 })

  let user: Awaited<ReturnType<typeof getSessionUser>>
  try {
    user = await getSessionUser()
  } catch {
    return NextResponse.json({ error: 'We could not verify your account. Please try again.' }, { status: 503 })
  }
  if (!user) return NextResponse.json({ requiresAuth: true }, { status: 401 })

  const body = await request.json().catch(() => null) as { plan?: unknown } | null
  const plan = body?.plan
  if (plan !== 'pro' && plan !== 'agency') {
    return NextResponse.json({ error: 'Choose a valid VibeDeck plan.' }, { status: 400 })
  }

  const productId = plan === 'pro'
    ? process.env.DODO_VIBEDECK_PRO_PRODUCT_ID
    : process.env.DODO_VIBEDECK_AGENCY_PRODUCT_ID
  const apiKey = process.env.DODO_PAYMENTS_API_KEY

  if (!apiKey || !productId) {
    return NextResponse.json({ error: 'Checkout is not configured yet. Please try again shortly.' }, { status: 503 })
  }

  try {
    const dodo = new DodoPayments({ bearerToken: apiKey, environment: 'live_mode' })
    const checkout = await dodo.checkoutSessions.create({
      product_cart: [{ product_id: productId, quantity: 1 }],
      subscription_data: plan === 'pro' ? { trial_period_days: 7 } : undefined,
      customer: user.email ? { email: user.email } : undefined,
      return_url: new URL('/dashboard?upgraded=true', request.url).toString(),
      cancel_url: new URL('/#pricing', request.url).toString(),
      metadata: { user_id: user.id, plan },
    })

    if (!checkout.checkout_url) throw new Error('Missing checkout URL')
    const checkoutUrl = new URL(checkout.checkout_url)
    if (checkoutUrl.protocol !== 'https:' || !checkoutUrl.hostname.endsWith('.dodopayments.com')) {
      throw new Error('Unexpected checkout URL')
    }

    return NextResponse.json({ checkoutUrl: checkoutUrl.toString() })
  } catch {
    return NextResponse.json({ error: 'We could not connect to secure checkout. Please try again.' }, { status: 502 })
  }
}
