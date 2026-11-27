import { notFound } from 'next/navigation'
import PublicDeck from '@/components/public-deck'
import { dbQuery } from '@/lib/db'

const demoDeck = { name: 'Sofia Laurent', niche: 'Beauty · Lifestyle · Wellness', bio: 'I create thoughtful beauty and lifestyle stories for a community that values the little things. From everyday rituals to considered favorites, my work brings people closer to the brands they love.', followers: '248K', views: '86K', engagement: '6.8%', location: 'United States · 72%', packages: ['1x Dedicated TikTok + usage rights — $450', '3x Instagram stories — $650'], email: 'hello@sofialaurent.com', whatsapp: '+1 (212) 555 0148', theme: 'cream', pages: [{ id: 'sofia-about', title: 'About Sofia', content: 'Beauty, wellness, and the everyday rituals that make life feel a little more considered. I’m Sofia, a New York-based creator sharing honest recommendations and thoughtful stories with a community of curious, style-minded people.' }, { id: 'sofia-work', title: 'Selected Work', content: 'GLOSSIER — A day-in-the-life routine built around everyday essentials.\nrhode — A first-impressions skincare story with an honest, personal point of view.\nOLAPLEX — A saveable hair-care routine focused on healthy, lasting results.' }, { id: 'sofia-partnerships', title: 'Partnerships', content: 'Dedicated TikTok video with usage rights — $450\nThree Instagram Stories — $650\n\nEvery collaboration is tailored to the brief, audience, and story we want to tell together.' }, { id: 'sofia-contact', title: 'Let’s Work Together', content: 'Have a thoughtful campaign in mind? I’d love to hear about it. Use the inquiry form below to share your brand, timeline, and a little about what you’re building.' }] }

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
