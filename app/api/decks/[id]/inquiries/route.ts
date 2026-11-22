import { NextResponse } from 'next/server'
import { dbQuery } from '@/lib/db'
import { isAuthRateLimited, recordAuthAttempt } from '@/lib/auth/rate-limit'
import { isSameOriginRequest } from '@/lib/auth/session'

const isUuid = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
const text = (value: unknown, maxLength: number) => typeof value === 'string' ? value.trim().slice(0, maxLength) : ''

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: 'Request rejected.' }, { status: 403 })
  const { id } = await context.params
  if (!isUuid(id)) return NextResponse.json({ error: 'Deck not found.' }, { status: 404 })

  const rawBody = await request.text()
  if (Buffer.byteLength(rawBody, 'utf8') > 10_000) return NextResponse.json({ error: 'Request too large.' }, { status: 413 })
  const body = await Promise.resolve().then(() => JSON.parse(rawBody)).catch(() => null) as Record<string, unknown> | null
  const brandName = text(body?.brandName, 100)
  const email = text(body?.email, 254).toLowerCase()
  const message = text(body?.message, 2_000)
  const packageName = text(body?.packageName, 200) || null
  const campaignTimeline = text(body?.campaignTimeline, 200) || null

  if (!brandName || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message) {
    return NextResponse.json({ error: 'Add your brand name, a valid email, and a short message.' }, { status: 400 })
  }

  try {
    if (await isAuthRateLimited(request, 'inquiry', '')) {
      return NextResponse.json({ error: 'Too many messages. Please try again later.' }, { status: 429 })
    }
    await recordAuthAttempt(request, 'inquiry', '')
    if (await isAuthRateLimited(request, 'inquiry', '')) {
      return NextResponse.json({ error: 'Too many messages. Please try again later.' }, { status: 429 })
    }

    const deck = await dbQuery<{ id: string }>(
      'select id from public.vibedeck_decks where id = $1 and published = true limit 1',
      [id],
    )
    if (!deck.rows[0]) return NextResponse.json({ error: 'Deck not found.' }, { status: 404 })

    await dbQuery(
      `insert into public.vibedeck_inquiries
        (deck_id, brand_name, email, message, package_name, campaign_timeline)
       values ($1, $2, $3, $4, $5, $6)`,
      [id, brandName, email, message, packageName, campaignTimeline],
    )
    return NextResponse.json({ ok: true }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'We could not send your note just now. Please try again.' }, { status: 503 })
  }
}
