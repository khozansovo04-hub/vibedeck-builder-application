import { NextResponse } from 'next/server'
import { dbQuery } from '@/lib/db'
import { getSessionUser, isSameOriginRequest } from '@/lib/auth/session'
import { pageLimitForPlan } from '@/lib/magazine'

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: 'Request rejected.' }, { status: 403 })

  try {
    const user = await getSessionUser()
    if (!user) return NextResponse.json({ error: 'Sign in to publish your deck.' }, { status: 401 })

    const rawBody = await request.text()
    if (Buffer.byteLength(rawBody, 'utf8') > 4_000_000) {
      return NextResponse.json({ error: 'This deck is too large to save.' }, { status: 413 })
    }
    let body: { slug?: unknown; content?: unknown }
    try {
      body = JSON.parse(rawBody) as { slug?: unknown; content?: unknown }
    } catch {
      return NextResponse.json({ error: 'The deck content is invalid.' }, { status: 400 })
    }
    const slug = typeof body.slug === 'string' ? body.slug.trim().toLowerCase() : ''
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 120) {
      return NextResponse.json({ error: 'Choose a valid public deck link.' }, { status: 400 })
    }
    if (!body.content || typeof body.content !== 'object' || Array.isArray(body.content)) {
      return NextResponse.json({ error: 'The deck content is invalid.' }, { status: 400 })
    }
    const content = body.content as Record<string, unknown>
    if (content.format === 'magazine') {
      if (!Array.isArray(content.pages) || content.pages.length < 1) {
        return NextResponse.json({ error: 'A digital magazine needs at least one page.' }, { status: 400 })
      }
      const pageLimit = pageLimitForPlan(user.plan)
      if (content.pages.length > pageLimit) {
        return NextResponse.json({ error: `Your current plan supports up to ${pageLimit} magazine pages.`, reason: 'page-limit', pageLimit }, { status: 403 })
      }
    }

    const result = await dbQuery<{ slug: string }>(
      `insert into public.vibedeck_decks (user_id, slug, content, published, updated_at)
       values ($1, $2, $3::jsonb, true, now())
       on conflict (slug) do update set
         content = excluded.content,
         published = true,
         updated_at = now()
       where public.vibedeck_decks.user_id = excluded.user_id
       returning slug`,
      [user.id, slug, JSON.stringify(body.content)],
    )
    if (!result.rows[0]) return NextResponse.json({ error: 'That deck link is already in use.' }, { status: 409 })
    return NextResponse.json({ slug: result.rows[0].slug }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json({ error: 'We could not save your deck right now. Please try again.' }, { status: 503 })
  }
}
