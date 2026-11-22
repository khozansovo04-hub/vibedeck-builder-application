import { NextResponse } from 'next/server'
import { dbQuery } from '@/lib/db'
import { isSameOriginRequest } from '@/lib/auth/session'

const isUuid = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: 'Request rejected.' }, { status: 403 })
  const { id } = await context.params
  if (!isUuid(id)) return NextResponse.json({ error: 'Deck not found.' }, { status: 404 })

  try {
    const deck = await dbQuery<{ id: string }>(
      'select id from public.vibedeck_decks where id = $1 and published = true limit 1',
      [id],
    )
    if (!deck.rows[0]) return NextResponse.json({ error: 'Deck not found.' }, { status: 404 })

    const userAgent = request.headers.get('user-agent') ?? ''
    const source = /mobi|android|iphone|ipad/i.test(userAgent) ? 'mobile' : 'desktop'
    await dbQuery('insert into public.vibedeck_views (deck_id, source) values ($1, $2)', [id, source])
    return new NextResponse(null, { status: 204 })
  } catch {
    return NextResponse.json({ error: 'Could not record this view.' }, { status: 503 })
  }
}
