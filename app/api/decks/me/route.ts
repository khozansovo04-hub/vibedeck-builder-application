import { NextResponse } from 'next/server'
import { dbQuery } from '@/lib/db'
import { getSessionUser } from '@/lib/auth/session'

export async function GET() {
  try {
    const user = await getSessionUser()
    if (!user) return NextResponse.json({ error: 'Sign in to load your deck.' }, { status: 401, headers: { 'Cache-Control': 'no-store' } })

    const deckResult = await dbQuery<{ id: string; slug: string; content: Record<string, unknown> }>(
      'select id, slug, content from public.vibedeck_decks where user_id = $1 order by updated_at desc limit 1',
      [user.id],
    )
    const deck = deckResult.rows[0]
    if (!deck) return NextResponse.json({ deck: null, views: [], viewCount: 0, inquiries: [] }, { headers: { 'Cache-Control': 'no-store' } })

    const [viewsResult, viewCountResult, inquiriesResult] = await Promise.all([
      dbQuery<{ source: string | null; viewed_at: Date }>(
        'select source, viewed_at from public.vibedeck_views where deck_id = $1 order by viewed_at desc limit 20',
        [deck.id],
      ),
      dbQuery<{ count: string }>('select count(*)::text as count from public.vibedeck_views where deck_id = $1', [deck.id]),
      dbQuery<{ id: string; brand_name: string; email: string; message: string; package_name: string | null; campaign_timeline: string | null; created_at: Date }>(
        'select id, brand_name, email, message, package_name, campaign_timeline, created_at from public.vibedeck_inquiries where deck_id = $1 order by created_at desc limit 20',
        [deck.id],
      ),
    ])

    return NextResponse.json({
      deck: { id: deck.id, slug: deck.slug, content: deck.content },
      views: viewsResult.rows,
      viewCount: Number(viewCountResult.rows[0]?.count ?? 0),
      inquiries: inquiriesResult.rows,
    }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json({ error: 'We could not load your deck right now.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
  }
}
