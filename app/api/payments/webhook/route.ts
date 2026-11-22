import DodoPayments from 'dodopayments'
import { NextResponse } from 'next/server'
import { withTransaction } from '@/lib/db'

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

const activeEvents = new Set(['subscription.active', 'subscription.renewed', 'subscription.plan_changed', 'subscription.unpaused'])
const stringValue = (value: unknown) => typeof value === 'string' ? value : null
const isUuid = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)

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
  const metadata = data.metadata && typeof data.metadata === 'object' ? data.metadata as Record<string, unknown> : {}
  const userId = stringValue(metadata.user_id)
  const productId = stringValue(data.product_id)
  const productPlan = productId === process.env.DODO_VIBEDECK_PRO_PRODUCT_ID
    ? 'pro'
    : productId === process.env.DODO_VIBEDECK_AGENCY_PRODUCT_ID
      ? 'agency'
      : null
  if (!productPlan) return NextResponse.json({ received: true })

  if (metadata.plan !== undefined && metadata.plan !== productPlan) {
    return NextResponse.json({ error: 'Subscription plan does not match the purchased product.' }, { status: 400 })
  }

  const subscriptionId = stringValue(data.subscription_id) ?? stringValue(data.id)
  if (!userId || !isUuid(userId) || !subscriptionId || !productId) {
    return NextResponse.json({ error: 'Subscription event is missing account details.' }, { status: 400 })
  }

  const customer = data.customer && typeof data.customer === 'object' ? data.customer as Record<string, unknown> : {}
  const status = (stringValue(data.status) ?? (activeEvents.has(event.type) ? 'active' : event.type.slice('subscription.'.length))).slice(0, 64)
  const isActive = activeEvents.has(event.type) || status === 'active'
  const rawPeriodEnd = stringValue(data.current_period_end) ?? stringValue(data.next_billing_date)
  const parsedPeriodEnd = rawPeriodEnd ? new Date(rawPeriodEnd) : null
  const currentPeriodEnd = parsedPeriodEnd && !Number.isNaN(parsedPeriodEnd.getTime()) ? parsedPeriodEnd.toISOString() : null

  try {
    const applied = await withTransaction(async (client) => {
      const account = await client.query<{ id: string }>(
        'select id from public.vibedeck_users where id = $1 for update',
        [userId],
      )
      if (!account.rows[0]) return false

      const existing = await client.query<{ dodo_subscription_id: string | null }>(
        'select dodo_subscription_id from public.vibedeck_subscriptions where user_id = $1 for update',
        [userId],
      )
      const currentSubscriptionId = existing.rows[0]?.dodo_subscription_id
      const isCurrentSubscription = !currentSubscriptionId || currentSubscriptionId === subscriptionId
      if (isCurrentSubscription || isActive) {
        await client.query(
          `insert into public.vibedeck_subscriptions
            (user_id, dodo_customer_id, dodo_subscription_id, dodo_product_id, plan, status, current_period_end, updated_at)
           values ($1, $2, $3, $4, $5, $6, $7, now())
           on conflict (user_id) do update set
             dodo_customer_id = excluded.dodo_customer_id,
             dodo_subscription_id = excluded.dodo_subscription_id,
             dodo_product_id = excluded.dodo_product_id,
             plan = excluded.plan,
             status = excluded.status,
             current_period_end = excluded.current_period_end,
             updated_at = now()`,
          [userId, stringValue(data.customer_id) ?? stringValue(customer.customer_id), subscriptionId, productId, productPlan, status, currentPeriodEnd],
        )

        if (isActive) {
          await client.query('update public.vibedeck_users set plan = $2 where id = $1', [userId, productPlan])
        } else if (isCurrentSubscription) {
          await client.query("update public.vibedeck_users set plan = 'free' where id = $1", [userId])
        }
      }
      return true
    })

    if (!applied) return NextResponse.json({ received: true })
    return NextResponse.json({ received: true })
  } catch {
    return NextResponse.json({ error: 'Could not save subscription status.' }, { status: 500 })
  }
}
