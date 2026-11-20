import DashboardStudio from '@/components/dashboard-studio'
import { createClient } from '@/lib/supabase/server'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return <DashboardStudio />

  const { data: saved } = await supabase.from('vibedeck_decks').select('id, slug, content').eq('user_id', user.id).order('updated_at', { ascending: false }).limit(1).maybeSingle()
  if (!saved) return <DashboardStudio initialUser={{ id: user.id, email: user.email }} />

  const [views, inquiries] = await Promise.all([
    supabase.from('vibedeck_views').select('source, viewed_at', { count: 'exact' }).eq('deck_id', saved.id).order('viewed_at', { ascending: false }).limit(20),
    supabase.from('vibedeck_inquiries').select('id, brand_name, email, message, package_name, campaign_timeline, created_at').eq('deck_id', saved.id).order('created_at', { ascending: false }).limit(20),
  ])
  const content = saved.content as Record<string, unknown>
  return <DashboardStudio
    initialUser={{ id: user.id, email: user.email }}
    initialDeck={{ ...content, packages: Array.isArray(content.packages) ? content.packages.join('\n') : String(content.packages ?? '') } as Partial<import('@/components/dashboard-studio').Deck>}
    initialSlug={saved.slug}
    initialViews={views.data ?? []}
    initialViewCount={views.count ?? 0}
    initialInquiries={inquiries.data ?? []}
  />
}
