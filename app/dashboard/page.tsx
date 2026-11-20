import DashboardStudio from '@/components/dashboard-studio'
import { createClient } from '@/lib/supabase/server'

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ purchase?: string; upgraded?: string }> }) {
  const query = await searchParams
  const purchasePlan: 'pro' | 'agency' | undefined = query.purchase === 'pro' || query.purchase === 'agency' ? query.purchase : undefined
  const purchaseComplete = query.upgraded === 'true'
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return <DashboardStudio purchasePlan={purchasePlan} purchaseComplete={purchaseComplete} />

  const [savedResult, subscriptionResult] = await Promise.all([
    supabase.from('vibedeck_decks').select('id, slug, content').eq('user_id', user.id).order('updated_at', { ascending: false }).limit(1).maybeSingle(),
    supabase.from('vibedeck_subscriptions').select('plan, status').eq('user_id', user.id).maybeSingle(),
  ])
  const saved = savedResult.data
  const initialPlan = subscriptionResult.data?.status === 'active' ? subscriptionResult.data.plan as 'pro' | 'agency' : null
  const dashboardProps = { initialUser: { id: user.id, email: user.email }, initialPlan, purchasePlan, purchaseComplete }
  if (!saved) return <DashboardStudio {...dashboardProps} />

  const [views, inquiries] = await Promise.all([
    supabase.from('vibedeck_views').select('source, viewed_at', { count: 'exact' }).eq('deck_id', saved.id).order('viewed_at', { ascending: false }).limit(20),
    supabase.from('vibedeck_inquiries').select('id, brand_name, email, message, package_name, campaign_timeline, created_at').eq('deck_id', saved.id).order('created_at', { ascending: false }).limit(20),
  ])
  const content = saved.content as Record<string, unknown>
  return <DashboardStudio
    {...dashboardProps}
    initialDeck={{ ...content, packages: Array.isArray(content.packages) ? content.packages.join('\n') : String(content.packages ?? '') } as Partial<import('@/components/dashboard-studio').Deck>}
    initialSlug={saved.slug}
    initialViews={views.data ?? []}
    initialViewCount={views.count ?? 0}
    initialInquiries={inquiries.data ?? []}
  />
}
