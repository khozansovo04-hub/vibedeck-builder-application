import DashboardStudio from '@/components/dashboard-studio'
import { getSessionUser } from '@/lib/auth/session'
import { dbQuery } from '@/lib/db'

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ purchase?: string; upgraded?: string }> }) {
  const query = await searchParams
  const purchasePlan: 'pro' | 'agency' | undefined = query.purchase === 'pro' || query.purchase === 'agency' ? query.purchase : undefined
  const purchaseComplete = query.upgraded === 'true'
  const user = await getSessionUser()
  if (!user) return <DashboardStudio purchasePlan={purchasePlan} purchaseComplete={purchaseComplete} />

  const savedResult = await dbQuery<{ id: string; slug: string; content: Record<string, unknown> }>(
    'select id, slug, content from public.vibedeck_decks where user_id = $1 order by updated_at desc limit 1',
    [user.id],
  )
  const saved = savedResult.rows[0]
  const initialPlan: 'pro' | 'agency' | null = user.plan === 'pro' || user.plan === 'agency' ? user.plan : null
  const dashboardProps = { initialUser: { id: user.id, email: user.email }, initialPlan, purchasePlan, purchaseComplete }
  if (!saved) return <DashboardStudio {...dashboardProps} />

  const [viewsResult, viewCountResult, inquiriesResult] = await Promise.all([
    dbQuery<{ source: string | null; viewed_at: Date }>(
      'select source, viewed_at from public.vibedeck_views where deck_id = $1 order by viewed_at desc limit 20',
      [saved.id],
    ),
    dbQuery<{ count: string }>('select count(*)::text as count from public.vibedeck_views where deck_id = $1', [saved.id]),
    dbQuery<{ id: string; brand_name: string; email: string; message: string; package_name: string | null; campaign_timeline: string | null; created_at: Date }>(
      'select id, brand_name, email, message, package_name, campaign_timeline, created_at from public.vibedeck_inquiries where deck_id = $1 order by created_at desc limit 20',
      [saved.id],
    ),
  ])
  const content = saved.content

  return <DashboardStudio
    {...dashboardProps}
    initialDeck={{ ...content, packages: Array.isArray(content.packages) ? content.packages.join('\n') : String(content.packages ?? '') } as Partial<import('@/components/dashboard-studio').Deck>}
    initialSlug={saved.slug}
    initialViews={viewsResult.rows.map((view) => ({ ...view, viewed_at: view.viewed_at.toISOString() }))}
    initialViewCount={Number(viewCountResult.rows[0]?.count ?? 0)}
    initialInquiries={inquiriesResult.rows.map((inquiry) => ({ ...inquiry, created_at: inquiry.created_at.toISOString() }))}
  />
}
