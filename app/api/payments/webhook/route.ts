import DodoPayments from 'dodopayments'
import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'

const subscriptionEvents = new Set([
  'subscription.active',
  'subscription.renewed',
  'subscription.updated',
  'subscription.plan_changed',
  'subscription.cancelled',
  'subscription.expired',
  'subscription.failed',
  'subscription.on_hold',
  'subscription.paused',
  'subscription.unpaused',
  'subscription.past_due',
])

const stringValue = (value: unknown) => typeof value === 'string' ? value : null

export async function POST(request: Request) {
  const signingKey = process.env.DODO_PAYMENTS_WEBHOOK_SECRET
  if (!signingKey) return NextResponse.json({ error: 'Webhook is not configured.' }, { status: 503 })

  const rawBody = await request.text()
  if (rawBody.length > 1_000_000) return NextResponse.json({ error: 'Payload too large.' }, { status: 413 })

  const webhookId = request.headers.get('webhook-id')
  const signature = request.headers.get('webhook-signature')
  const timestamp = request.headers.get('webhook-timestamp')
  if (!webhookId || !signature || !timestamp) {
    return NextResponse.json({ error: 'Missing signature headers.' }, { status: 400 })
  }

  let event: { type: string; data: Record<string, unknown> }
  try {
    const dodo = new DodoPayments({ webhookKey: signingKey, environment: 'live_mode' })
    event = await dodo.webhooks.unwrap(rawBody, {
      headers: { 'webhook-id': webhookId, 'webhook-signature': signature, 'webhook-timestamp': timestamp },
    }) as unknown as { type: string; data: Record<string, unknown> }
  } catch {
    return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 401 })
  }

  if (!subscriptionEvents.has(event.type)) return NextResponse.json({ received: true })

  const data = event.data
  const metadata = data.metadata && typeof data.metadata === 'object'
    ? data.metadata as Record<string, unknown>
    : {}
  const userId = stringValue(metadata.user_id)
  const productId = stringValue(data.product_id)
  const productPlan = productId === process.env.DODO_VIBEDECK_PRO_PRODUCT_ID
    ? 'pro'
    : productId === process.env.DODO_VIBEDECK_AGENCY_PRODUCT_ID
      ? 'agency'
      : null
  if (!productPlan) return NextResponse.json({ received: true })

  const planValue = metadata.plan
  if (planValue !== undefined && planValue !== productPlan) {
    return NextResponse.json({ error: 'Subscription plan does not match the purchased product.' }, { status: 400 })
  }
  const plan = productPlan
  const subscriptionId = stringValue(data.subscription_id) ?? stringValue(data.id)

  if (!userId || !subscriptionId || !productId) {
    return NextResponse.json({ error: 'Subscription event is missing account details.' }, { status: 400 })
  }

  const customer = data.customer && typeof data.customer === 'object'
    ? data.customer as Record<string, unknown>
    : {}
  const activeEvents = new Set(['subscription.active', 'subscription.renewed', 'subscription.plan_changed', 'subscription.unpaused'])
  const status = stringValue(data.status) ?? (activeEvents.has(event.type) ? 'active' : event.type.slice('subscription.'.length))
  const periodEnd = stringValue(data.current_period_end) ?? stringValue(data.next_billing_date)
  const supabase = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
  const { error } = await supabase.from('vibedeck_subscriptions').upsert({
    user_id: userId,
    dodo_customer_id: stringValue(data.customer_id) ?? stringValue(customer.customer_id),
    dodo_subscription_id: subscriptionId,
    dodo_product_id: productId,
    plan,
    status,
    current_period_end: periodEnd,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'user_id' })

  if (error) return NextResponse.json({ error: 'Could not save subscription status.' }, { status: 500 })
  return NextResponse.json({ received: true })
}
