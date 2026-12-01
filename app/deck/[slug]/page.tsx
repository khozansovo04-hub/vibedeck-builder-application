import { notFound } from 'next/navigation'
import PublicDeck from '@/components/public-deck'
import { dbQuery } from '@/lib/db'
import type { MagazineBlock } from '@/lib/magazine'

const demoDeck = { name: 'Sofia Laurent', niche: 'Beauty · Lifestyle · Wellness', bio: 'I create thoughtful beauty and lifestyle stories for a community that values the little things. From everyday rituals to considered favorites, my work brings people closer to the brands they love.', followers: '248K', views: '86K', engagement: '6.8%', location: 'United States · 72%', packages: ['1x Dedicated TikTok + usage rights — $450', '3x Instagram stories — $650'], email: 'hello@sofialaurent.com', whatsapp: '+1 (212) 555 0148', theme: 'cream' }

function normalizePageBlocks(value: unknown, plan: string): MagazineBlock[] {
  if (!Array.isArray(value)) return []
  return value.slice(0, 20).flatMap<MagazineBlock>((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return []
    const block = item as Record<string, unknown>
    const id = typeof block.id === 'string' ? block.id.slice(0, 120) : `block-${index}`
    if (block.type === 'quote') return [{ id, type: 'quote' as const, quote: typeof block.quote === 'string' ? block.quote.slice(0, 500) : '', attribution: typeof block.attribution === 'string' ? block.attribution.slice(0, 100) : '' }]
    if (block.type === 'logos') return [{ id, type: 'logos' as const, brands: Array.isArray(block.brands) ? block.brands.filter((brand): brand is string => typeof brand === 'string').slice(0, 12) : [] }]
    if (block.type === 'video' && (plan === 'pro' || plan === 'agency')) {
      if (!['youtube', 'tiktok', 'instagram'].includes(String(block.provider))) return []
      return [{ id, type: 'video' as const, provider: block.provider as 'youtube' | 'tiktok' | 'instagram', url: typeof block.url === 'string' ? block.url.slice(0, 1000) : '' }]
    }
    if (block.type === 'product' && plan === 'agency') return [{ id, type: 'product' as const, name: typeof block.name === 'string' ? block.name.slice(0, 100) : '', price: typeof block.price === 'string' ? block.price.slice(0, 30) : '', buyUrl: typeof block.buyUrl === 'string' ? block.buyUrl.slice(0, 1200) : '', imageUrl: typeof block.imageUrl === 'string' ? block.imageUrl.slice(0, 1200) : '' }]
    return []
  })
}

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
      blocks: normalizePageBlocks(page.blocks, saved.owner_plan),
    })) : [],
  } as typeof demoDeck} deckId={saved.id} ownerPlan={saved.owner_plan} />
}
