import { notFound } from 'next/navigation'
import PublicDeck from '@/components/public-deck'
import { dbQuery } from '@/lib/db'

const demoDeck = { name: 'Sofia Laurent', niche: 'Beauty · Lifestyle · Wellness', bio: 'I create thoughtful beauty and lifestyle stories for a community that values the little things. From everyday rituals to considered favorites, my work brings people closer to the brands they love.', followers: '248K', views: '86K', engagement: '6.8%', location: 'United States · 72%', packages: ['1x Dedicated TikTok + usage rights — $450', '3x Instagram stories — $650'], email: 'hello@sofialaurent.com', whatsapp: '+1 (212) 555 0148', theme: 'cream' }

export default async function DeckPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (slug === 'sofia-laurent') return <PublicDeck deck={demoDeck} demo />

  const result = await dbQuery<{ id: string; content: Record<string, unknown> }>(
    'select id, content from public.vibedeck_decks where slug = $1 and published = true limit 1',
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
  } as typeof demoDeck} deckId={saved.id} />
}
