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

  const productIdVariable = plan === 'pro' ? 'DODO_VIBEDECK_PRO_PRODUCT_ID' : 'DODO_VIBEDECK_AGENCY_PRODUCT_ID'
  const productId = process.env[productIdVariable]
  const apiKey = process.env.DODO_PAYMENTS_API_KEY
  const configuredEnvironment = process.env.DODO_PAYMENTS_ENVIRONMENT
  const environment = configuredEnvironment || (apiKey?.startsWith('dodo_test_') ? 'test_mode' : 'live_mode')

  if (!productId) {
    return NextResponse.json({ error: `${productIdVariable} is missing. Add the matching Dodo Payments product ID to your project environment.` }, { status: 503 })
  }
  if (!apiKey) {
    return NextResponse.json({ error: 'Dodo Payments is not configured: DODO_PAYMENTS_API_KEY is missing.' }, { status: 503 })
  }
  if (environment !== 'test_mode' && environment !== 'live_mode') {
    return NextResponse.json({ error: 'DODO_PAYMENTS_ENVIRONMENT must be either test_mode or live_mode.' }, { status: 503 })
  }
  if (!user.email) {
    return NextResponse.json({ error: 'Your signed-in account does not have an email address for checkout.' }, { status: 400 })
  }

  try {
    const dodo = new DodoPayments({ bearerToken: apiKey, environment })
    const checkout = await dodo.checkoutSessions.create({
      product_cart: [{ product_id: productId, quantity: 1 }],
      subscription_data: plan === 'pro' ? { trial_period_days: 7 } : undefined,
      customer: { email: user.email },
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
