import { notFound } from 'next/navigation'
import PublicDeck from '@/components/public-deck'
import { dbQuery } from '@/lib/db'

const demoDeck = { name: 'Sofia Laurent', niche: 'Beauty · Lifestyle · Wellness', bio: 'I create thoughtful beauty and lifestyle stories for a community that values the little things. From everyday rituals to considered favorites, my work brings people closer to the brands they love.', followers: '248K', views: '86K', engagement: '6.8%', location: 'United States · 72%', packages: ['1x Dedicated TikTok + usage rights — $450', '3x Instagram stories — $650'], email: 'hello@sofialaurent.com', whatsapp: '+1 (212) 555 0148', theme: 'cream' }

export default async function DeckPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (slug === 'sofia-laurent') return <PublicDeck deck={demoDeck} demo />

  const result = await dbQuery<{ id: string; content: Record<string, unknown>; owner_plan: string }>(
    `select d.id, d.content, u.plan as owner_plan
     from public.vibedeck_decks as d
     join public.vibedeck_users as u on u.id = d.user_id
     where d.slug = $1 and d.published = true
     limit 1`,
    [slug],
  )
  const saved = result.rows[0]
  if (!saved || !saved.content) notFound()

  const content = saved.content
  return <PublicDeck deck={{
    ...demoDeck,
    ...content,
    packages: Array.isArray(content.packages) ? content.packages as string[] : String(content.packages ?? demoDeck.packages[0]),
    brands: Array.isArray(content.brands) ? content.brands.filter((brand): brand is string => typeof brand === 'string') : [],
    featuredContent: Array.isArray(content.featuredContent) ? content.featuredContent.filter((item): item is { title: string; platform: string; views: string; coverUrl: string; url: string } => Boolean(item && typeof item === 'object')) : [],
    pages: Array.isArray(content.pages) ? content.pages.filter((page): page is Record<string, unknown> => Boolean(page && typeof page === 'object' && !Array.isArray(page))).map((page, index) => ({
      id: typeof page.id === 'string' ? page.id.slice(0, 120) : `page-${index + 1}`,
      title: typeof page.title === 'string' ? page.title.slice(0, 80) : `Page ${index + 1}`,
      content: typeof page.content === 'string' ? page.content.slice(0, 3000) : '',
      template: ['cover', 'editors-note', 'lookbook', 'feature', 'back-cover'].includes(String(page.template)) ? page.template : undefined,
      imageUrl: typeof page.imageUrl === 'string' ? page.imageUrl.slice(0, 1200) : undefined,
    })) : [],
  } as typeof demoDeck} deckId={saved.id} ownerPlan={saved.owner_plan} />
}
