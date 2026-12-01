export const MAGAZINE_TEMPLATES = [
  { id: 'cover', label: 'Cover Page' },
  { id: 'editors-note', label: "Editor's Note" },
  { id: 'lookbook', label: 'Lookbook / Product Grid' },
  { id: 'feature', label: 'Editorial Feature Spread' },
  { id: 'back-cover', label: 'Back Cover' },
] as const

export type MagazineTemplate = (typeof MAGAZINE_TEMPLATES)[number]['id']
export type DeckFormat = 'media-kit' | 'magazine'
export type MagazineBlock =
  | { id: string; type: 'quote'; quote: string; attribution: string }
  | { id: string; type: 'video'; url: string; provider: 'youtube' | 'tiktok' | 'instagram' }
  | { id: string; type: 'product'; imageUrl: string; name: string; price: string; buyUrl: string }
  | { id: string; type: 'logos'; brands: string[] }
export type MagazineLayout = { x: number; y: number; width: number; height: number; z: number }
export type MagazineCanvasImage = { id: string; url: string; alt: string; radius?: 'sharp' | 'rounded' | 'circle' }
export type MagazineCanvasText = { id: string; text: string }
export type MediaKitCanvasImage = { id: string; url: string; alt: string; radius?: 'sharp' | 'rounded' | 'circle' }
export type MagazinePage = {
  id: string
  title: string
  content: string
  template?: MagazineTemplate
  imageUrl?: string
  blocks?: MagazineBlock[]
  layout?: Record<string, MagazineLayout>
  canvasImages?: MagazineCanvasImage[]
  canvasTexts?: MagazineCanvasText[]
}

export function pageLimitForPlan(plan?: string | null) {
  if (plan === 'agency') return 50
  if (plan === 'pro') return 20
  return 4
}

export function nextMagazineUpgrade(limit: number) {
  if (limit < 20) return 'Creator Pro for up to 20 pages'
  if (limit < 50) return 'Agency for up to 50 pages'
  return ''
}

export function createStarterMagazinePages(name: string): MagazinePage[] {
  return [
    { id: crypto.randomUUID(), title: name || 'The Edit', content: 'A considered collection of stories, places, and pieces worth keeping.', template: 'cover' },
    { id: crypto.randomUUID(), title: "Editor's Note", content: 'A note on the ideas, rituals, and people that shaped this issue.', template: 'editors-note' },
    { id: crypto.randomUUID(), title: 'The Lookbook', content: 'The pieces I keep reaching for\nA closer look at the details\nMade for everyday rituals', template: 'lookbook' },
    { id: crypto.randomUUID(), title: 'Until Next Time', content: 'Thank you for spending a little time here.\nFor thoughtful collaborations, get in touch.', template: 'back-cover' },
  ]
}

export function magazineTemplateFor(page: MagazinePage, index: number, total: number): MagazineTemplate {
  if (page.template) return page.template
  if (index === 0) return 'cover'
  if (index === total - 1) return 'back-cover'
  return 'feature'
}
