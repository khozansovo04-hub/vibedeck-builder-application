'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import { ArrowRight, Copy, Eye, EyeOff, ExternalLink, ImagePlus, LoaderCircle, Monitor, Send, Sparkles, Smartphone } from 'lucide-react'
import DashboardUserMenu from '@/components/dashboard-user-menu'
import ExportEventKit from '@/components/export-event-kit'
import CreativeDirectorChat from '@/components/creative-director-chat'
import BrandPitchWriter from '@/components/brand-pitch-writer'
import DeckShowcaseEditor, { type FeaturedContentItem } from '@/components/deck-showcase-editor'
import CurrencySwitcher from '@/components/currency-switcher'
import MagazineEditor from '@/components/magazine-editor'
import MagazineReader, { MagazineBlockView } from '@/components/magazine-reader'
import MediaPicker, { type MediaSelection } from '@/components/media-picker'
import MediaKitCanvas from '@/components/media-kit-canvas'
import RichPageBlocks from '@/components/rich-page-blocks'
import { createStarterMagazinePages, pageLimitForPlan, type DeckFormat, type MagazineBlock, type MagazinePage, type MagazineTemplate } from '@/lib/magazine'
import { formatDeckPrice, type DeckCurrency } from '@/lib/currency'
import { useAuth } from '@/components/auth-provider'
import useSWR from 'swr'

export type Deck = { name: string; niche: string; bio: string; followers: string; views: string; engagement: string; location: string; packages: string; email: string; whatsapp: string; theme: string; typography?: string; boldHeadings?: boolean; textColor?: string; autoContrast?: boolean; pillars?: string[]; pitch?: string; currency?: DeckCurrency; brands?: string[]; featuredContent?: FeaturedContentItem[]; photoFrame?: 'arch' | 'circle' | 'rounded' | 'sharp' | 'pill' | 'banner' | 'oval' | 'diamond' | 'hexagon' | 'angled' | 'polaroid' | 'wave'; photoSize?: 'mini' | 'compact' | 'medium' | 'standard' | 'large' | 'hero' | 'monumental' | 'full'; photoFit?: 'face' | 'center' | 'contain'; photoUrl?: string; format?: DeckFormat; pages?: MagazinePage[]; canvasLayout?: Record<string, import('@/lib/magazine').MagazineLayout>; canvasImages?: import('@/lib/magazine').MediaKitCanvasImage[]; canvasTextValues?: Record<string, string>; canvasTextItems?: { id: string; text: string }[]; canvasBackgroundUrl?: string }
const starterDeck: Deck = { name: 'Sofia Laurent', niche: 'Beauty · Lifestyle · Wellness', bio: 'I create thoughtful beauty and lifestyle stories for a community that values the little things. From everyday rituals to considered favorites, my work brings people closer to the brands they love.', followers: '248K', views: '86K', engagement: '6.8%', location: 'United States · 72%', packages: '1x Dedicated TikTok + usage rights — $450', email: 'hello@sofialaurent.com', whatsapp: '+1 (212) 555 0148', theme: 'cream', typography: 'vogue', boldHeadings: false, textColor: '#111111', autoContrast: true, pillars: [], currency: 'USD', brands: [], featuredContent: [], photoFrame: 'rounded', photoSize: 'standard', photoFit: 'face', pages: [{ id: 'sofia-about', title: 'About Sofia', content: 'Beauty, wellness, and the everyday rituals that make life feel a little more considered. I’m Sofia, a New York-based creator sharing honest recommendations and thoughtful stories with a community of curious, style-minded people.' }, { id: 'sofia-work', title: 'Selected Work', content: 'GLOSSIER — A day-in-the-life routine built around everyday essentials.\nrhode — A first-impressions skincare story with an honest, personal point of view.\nOLAPLEX — A saveable hair-care routine focused on healthy, lasting results.' }, { id: 'sofia-partnerships', title: 'Partnerships', content: 'Dedicated TikTok video with usage rights — $450\nThree Instagram Stories — $650\n\nEvery collaboration is tailored to the brief, audience, and story we want to tell together.' }, { id: 'sofia-contact', title: 'Let’s Work Together', content: 'Have a thoughtful campaign in mind? I’d love to hear about it. Use the inquiry form below to share your brand, timeline, and a little about what you’re building.' }] }
const themes = [
  { id: 'cream', name: 'Editorial Cream' }, { id: 'noir', name: 'Obsidian Noir' }, { id: 'blush', name: 'Blush Atelier' },
  { id: 'emerald', name: 'Emerald Velvet' }, { id: 'sapphire', name: 'Midnight Sapphire' }, { id: 'sage', name: 'Sage Botanical' },
  { id: 'espresso', name: 'Espresso Silk' }, { id: 'burgundy', name: 'Burgundy Chateau' }, { id: 'pearl', name: 'Pearl Minimal' },
  { id: 'lavender', name: 'Lavender Mist' }, { id: 'terracotta', name: 'Terracotta Sun' }, { id: 'titanium', name: 'Cyber Titanium' },
  { id: 'coastal', name: 'Coastal Glass' }, { id: 'honeycomb', name: 'Honeycomb Gold' }, { id: 'rosewood', name: 'Rosewood' },
  { id: 'glacier', name: 'Glacier Blue' }, { id: 'poppy', name: 'Poppy Red' },
] as const
const typographyStyles = [
  { id: 'vogue', name: 'Vogue Editorial Serif' }, { id: 'power', name: 'Bold Power Sans' },
  { id: 'whisper', name: 'Whisper Light' }, { id: 'parisian', name: 'Parisian Italic' },
  { id: 'atelier', name: 'Atelier Script' }, { id: 'caps', name: 'Luxury All-Caps' },
  { id: 'mono', name: 'Modern Tech Mono' }, { id: 'didone', name: 'High-Contrast Didone' },
  { id: 'runway', name: 'Condensed Runway' }, { id: 'humanist', name: 'Warm Humanist' },
] as const
const inkPresets = [
  { label: 'Obsidian Black', value: '#111111' }, { label: 'Pure Ivory', value: '#FAF8F5' },
  { label: 'Champagne Gold', value: '#C89B3C' }, { label: 'Deep Espresso', value: '#2C1E16' },
  { label: 'Rose Gold', value: '#B76E79' }, { label: 'Slate Charcoal', value: '#334155' },
  { label: 'Pure White', value: '#FFFFFF' }, { label: 'Solar Yellow', value: '#F4C542' },
  { label: 'Botanical Green', value: '#2F7A59' }, { label: 'Ocean Blue', value: '#168AAD' },
  { label: 'Violet Ink', value: '#6554C0' }, { label: 'Plum Velvet', value: '#8A4568' },
  { label: 'Midnight Navy', value: '#1E3A5F' }, { label: 'Forest Green', value: '#245C45' },
  { label: 'Deep Teal', value: '#0F766E' }, { label: 'Cobalt Blue', value: '#2563EB' },
  { label: 'Indigo Ink', value: '#4338CA' }, { label: 'Crimson', value: '#A61B1B' },
  { label: 'Burnt Sienna', value: '#9A3412' }, { label: 'Berry', value: '#9D174D' },
  { label: 'Royal Plum', value: '#6B2F80' }, { label: 'Steel Slate', value: '#475569' },
]
const photoFrameOptions = [
  { id: 'arch' as const, name: 'Luxury Arch', symbol: '𝐀' },
  { id: 'circle' as const, name: 'Circle', symbol: '●' },
  { id: 'rounded' as const, name: 'Soft Rounded Square', symbol: '■' },
  { id: 'sharp' as const, name: 'Sharp Editorial Rectangle', symbol: '□' },
  { id: 'pill' as const, name: 'Organic Pill / Capsule', symbol: '◆' },
  { id: 'banner' as const, name: 'Full-Bleed Header Banner', symbol: '—' },
  { id: 'oval' as const, name: 'Portrait Oval', symbol: '◯' },
  { id: 'diamond' as const, name: 'Diamond', symbol: '◇' },
  { id: 'hexagon' as const, name: 'Hexagon', symbol: '⬡' },
  { id: 'angled' as const, name: 'Angled Editorial', symbol: '▱' },
  { id: 'polaroid' as const, name: 'Polaroid', symbol: '▣' },
  { id: 'wave' as const, name: 'Soft Wave', symbol: '≈' },
]
const photoSizeOptions = [
  { id: 'mini' as const, name: 'Mini Accent', desc: 'Petite profile detail' },
  { id: 'compact' as const, name: 'Compact', desc: 'Small subtle portrait' },
  { id: 'medium' as const, name: 'Editorial Medium', desc: 'A little more presence' },
  { id: 'standard' as const, name: 'Standard', desc: 'Balanced editorial size' },
  { id: 'large' as const, name: 'Large Portrait', desc: 'Prominent profile feature' },
  { id: 'hero' as const, name: 'Hero Statement', desc: 'Large bold showcase' },
  { id: 'monumental' as const, name: 'Monumental', desc: 'Oversized visual anchor' },
  { id: 'full' as const, name: 'Full Height', desc: 'Maximum portrait impact' },
]
const photoFitOptions = [
  { id: 'face' as const, name: 'Top / Face', desc: 'Focus on face' },
  { id: 'center' as const, name: 'Center', desc: 'Centered framing' },
  { id: 'contain' as const, name: 'Full Frame / Contain', desc: 'Show all content' }
]
const recentViews = [{ city: 'New York, US', when: '1m 42s ago', device: 'Desktop' }, { city: 'London, UK', when: '18m ago', device: 'Mobile' }, { city: 'Los Angeles, US', when: '2h ago', device: 'Desktop' }]

type BillingPlan = 'pro' | 'agency'
type DashboardProps = { initialUser?: { id: string; email?: string }; initialDeck?: Partial<Deck>; initialSlug?: string; initialViews?: { source: string | null; viewed_at: string }[]; initialViewCount?: number; initialInquiries?: { id: string; brand_name: string; email: string; message: string; package_name?: string | null; campaign_timeline?: string | null; created_at: string }[]; initialPlan?: BillingPlan | null; purchasePlan?: BillingPlan; purchaseComplete?: boolean }

async function fetchEntitlement(url: string) {
  const response = await fetch(url)
  if (!response.ok) throw new Error('Could not load subscription status.')
  return response.json() as Promise<{ plan: BillingPlan | null; status: string | null }>
}

export default function DashboardStudio({ initialUser, initialDeck, initialSlug, initialViews = [], initialViewCount = 0, initialInquiries = [], initialPlan = null, purchasePlan, purchaseComplete = false }: DashboardProps) {
  const router = useRouter()
  const [deck, setDeck] = useState<Deck>(() => ({ ...starterDeck, ...initialDeck, pages: initialDeck ? initialDeck.pages ?? [] : starterDeck.pages }))
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false)
  const [mediaTarget, setMediaTarget] = useState<{ kind: 'profile' } | { kind: 'kit-image'; imageId?: string } | { kind: 'kit-background' } | { kind: 'page'; pageId: string } | { kind: 'block'; pageId: string; blockId: string } | { kind: 'canvas-image'; pageId: string; imageId?: string } | { kind: 'featured'; index: number }>({ kind: 'profile' })
  const [activeTab, setActiveTab] = useState<'edit' | 'share'>('edit')
  const { user: authUser, initialized: authInitialized, signIn, signUp, signInWithGoogle, sendPasswordReset } = useAuth()
  const user = authInitialized ? authUser : initialUser ?? null
  const { data: entitlement } = useSWR(user ? '/api/billing/entitlement' : null, fetchEntitlement, {
    refreshInterval: (current) => purchaseComplete && !current?.plan ? 2500 : 0,
    revalidateOnFocus: true,
  })
  const activePlan = entitlement ? entitlement.plan : initialPlan
  const magazinePageLimit = pageLimitForPlan(activePlan)
  const [savedViews, setSavedViews] = useState(initialViews)
  const [savedViewCount, setSavedViewCount] = useState(initialViewCount)
  const [savedInquiries, setSavedInquiries] = useState(initialInquiries)

  const [authOpen, setAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState<'sign-in' | 'sign-up'>('sign-up')
  const [authError, setAuthError] = useState('')
  const [authMessage, setAuthMessage] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const passwordMismatch = authMode === 'sign-up' && confirmPassword.length > 0 && password !== confirmPassword
  const [proModalOpen, setProModalOpen] = useState(false)
  const [fullScreenPreview, setFullScreenPreview] = useState(false)
  const [busy, setBusy] = useState(false)
  const [polishing, setPolishing] = useState(false)
  const [polishError, setPolishError] = useState('')
  const [generatingDeck, setGeneratingDeck] = useState(false)
  const [generationStatus, setGenerationStatus] = useState('')
  const [generateModalOpen, setGenerateModalOpen] = useState(false)
  const [assistantOpen, setAssistantOpen] = useState(false)
  const [generationError, setGenerationError] = useState('')
  const [generationForm, setGenerationForm] = useState({ name: starterDeck.name, niche: 'Beauty', audience: '248K followers · 86K reach', tone: 'Editorial Luxury' })
  const [generationFormat, setGenerationFormat] = useState<DeckFormat>('media-kit')
  const [generationPageCount, setGenerationPageCount] = useState(4)
  const [generationPrompt, setGenerationPrompt] = useState('')
  const [planLimitNotice, setPlanLimitNotice] = useState('')
  const [generatedPitch, setGeneratedPitch] = useState(initialDeck?.pitch ?? '')
  const [pitchCopying, setPitchCopying] = useState(false)
  const [pitchCopied, setPitchCopied] = useState(false)
  const [savedSlug, setSavedSlug] = useState(initialSlug ?? '')
  const [status, setStatus] = useState('')
  const [checkoutBusy, setCheckoutBusy] = useState(false)
  const [checkoutError, setCheckoutError] = useState('')
  const [copied, setCopied] = useState(false)
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop')
  const [previewPageIndex, setPreviewPageIndex] = useState(0)
  const loadSavedDeck = useCallback(async () => {
    try {
      const response = await fetch('/api/decks/me', { cache: 'no-store' })
      if (!response.ok) return
      const result = await response.json() as {
        deck: { slug: string; content: Partial<Deck> & { packages?: string[] } } | null
        views: { source: string | null; viewed_at: string }[]
        viewCount: number
        inquiries: { id: string; brand_name: string; email: string; message: string; package_name?: string | null; campaign_timeline?: string | null; created_at: string }[]
      }
      if (!result.deck) return
      const content = result.deck.content
      setDeck({ ...starterDeck, ...content, pages: Array.isArray(content.pages) ? content.pages : [], packages: Array.isArray(content.packages) ? content.packages.join('\n') : content.packages ?? starterDeck.packages })
      setGeneratedPitch(typeof content.pitch === 'string' ? content.pitch : '')
      setSavedSlug(result.deck.slug)
      setSavedViews(result.views)
      setSavedViewCount(result.viewCount)
      setSavedInquiries(result.inquiries)
    } catch {
      setStatus('We could not load your saved deck. Please try again.')
    }
  }, [])

  useEffect(() => {
    if (!user) return
    if (authOpen) {
      setAuthOpen(false)
      setAuthError('')
      setAuthMessage('')
      setStatus('Signed in successfully.')
    }
    if (user.id !== initialUser?.id) void loadSavedDeck()
  }, [user?.id, initialUser?.id, authOpen, loadSavedDeck])

  const handleAuthSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (authMode === 'sign-up' && (Array.from(password).length < 12 || password !== confirmPassword)) {
      setAuthError(password !== confirmPassword ? 'Passwords do not match.' : 'Choose a password with at least 12 characters.')
      return
    }
    setBusy(true)
    setAuthError('')
    setAuthMessage('')

    try {
      if (authMode === 'sign-up') {
        await signUp(email, password)
        setAuthMode('sign-in')
        setAuthMessage('We sent a verification link to your email. Verify your address, then sign in here.')
        setStatus('Check your inbox to verify your email address.')
      } else {
        await signIn(email, password)
        setAuthOpen(false)
        setStatus('Signed in successfully.')
      }
      setPassword('')
      setConfirmPassword('')
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'The request could not be completed.')
    } finally {
      setBusy(false)
    }
  }

  const handleGoogleSignIn = async () => {
    setBusy(true)
    setAuthError('')
    setAuthMessage('')
    try {
      await signInWithGoogle()
      setAuthOpen(false)
      setStatus('Signed in successfully.')
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'We could not sign in with Google. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const handlePasswordReset = async () => {
    setAuthError('')
    setAuthMessage('')
    if (!email.trim()) {
      setAuthError('Enter your email address first.')
      return
    }
    setBusy(true)
    try {
      await sendPasswordReset(email)
      setAuthMessage('If an account exists for this address, a password reset email will be sent.')
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'We could not send a reset email. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const update = (key: keyof Deck, value: string) => setDeck((prev) => ({ ...prev, [key]: value }))
  const applyAssistantDeck = (nextDeck: Partial<Deck>) => {
    setDeck((current) => ({ ...current, ...nextDeck }))
    if (typeof nextDeck.pitch === 'string') {
      setGeneratedPitch(nextDeck.pitch)
      setPitchCopied(false)
    }
  }
  const openMediaPicker = (target: typeof mediaTarget) => { setMediaTarget(target); setMediaPickerOpen(true) }
  const updateMagazineBlock = (pageId: string, block: MagazineBlock) => setDeck(current => ({ ...current, pages: (current.pages ?? []).map(page => page.id === pageId ? { ...page, blocks: (page.blocks ?? []).map(existing => existing.id === block.id ? block : existing) } : page) }))
  const addMagazineBlock = (pageId: string, type: MagazineBlock['type']) => {
    const requiredPlan = type === 'product' ? 'agency' : type === 'video' ? 'pro' : null
    if (requiredPlan === 'agency' && activePlan !== 'agency') { setPlanLimitNotice('Shoppable product cards are included with Agency. Upgrade to add product photos, prices, and Buy Now links.'); setProModalOpen(true); return }
    if (requiredPlan === 'pro' && !isPro) { setPlanLimitNotice('Video embeds are included with Creator Pro and Agency. Upgrade to add YouTube, TikTok, and Instagram Reels.'); setProModalOpen(true); return }
    const id = crypto.randomUUID()
    const block: MagazineBlock = type === 'quote' ? { id, type, quote: '', attribution: '' } : type === 'video' ? { id, type, url: '', provider: 'youtube' } : type === 'product' ? { id, type, imageUrl: '', name: '', price: '', buyUrl: '' } : { id, type, brands: [] }
    setDeck(current => ({ ...current, pages: (current.pages ?? []).map(page => page.id === pageId ? { ...page, blocks: [...(page.blocks ?? []), block] } : page) }))
  }
  const removeMagazineBlock = (pageId: string, blockId: string) => setDeck(current => ({ ...current, pages: (current.pages ?? []).map(page => page.id === pageId ? { ...page, blocks: (page.blocks ?? []).filter(block => block.id !== blockId) } : page) }))
  const applyMediaSelection = (selection: MediaSelection) => {
    if (selection.kind === 'video') {
      if (mediaTarget.kind === 'page' || mediaTarget.kind === 'block') {
        const pageId = mediaTarget.pageId
        setDeck(current => ({ ...current, pages: (current.pages ?? []).map(page => {
          if (page.id !== pageId) return page
          const blocks = [...(page.blocks ?? [])]
          const existing = mediaTarget.kind === 'block' ? blocks.findIndex(block => block.id === mediaTarget.blockId && block.type === 'video') : -1
          const video: MagazineBlock = { id: existing >= 0 ? blocks[existing].id : crypto.randomUUID(), type: 'video', url: selection.url, provider: selection.provider }
          if (existing >= 0) blocks[existing] = video
          else blocks.push(video)
          return { ...page, blocks }
        }) }))
      } else setStatus('Video embeds can be added to a magazine page. Choose the page first.')
      return
    }
    if (mediaTarget.kind === 'profile') setDeck(current => ({ ...current, photoUrl: selection.url }))
    if (mediaTarget.kind === 'kit-background') setDeck(current => ({ ...current, canvasBackgroundUrl: selection.url }))
    if (mediaTarget.kind === 'kit-image') setDeck(current => {
      if (mediaTarget.imageId === 'photo') return { ...current, photoUrl: selection.url }
      if (mediaTarget.imageId?.startsWith('featured-image-')) {
        const index = Number(mediaTarget.imageId.slice('featured-image-'.length))
        return { ...current, featuredContent: (current.featuredContent ?? []).map((item, currentIndex) => currentIndex === index ? { ...item, coverUrl: selection.url } : item) }
      }
      const images = current.canvasImages ?? []
      if (mediaTarget.imageId) return { ...current, canvasImages: images.map(image => image.id === mediaTarget.imageId ? { ...image, url: selection.url } : image) }
      const id = crypto.randomUUID()
      return { ...current, canvasImages: [...images, { id, url: selection.url, alt: 'Media kit image', radius: 'rounded' }], canvasLayout: { ...current.canvasLayout, [id]: { x: 65, y: 35, width: 25, height: 18, z: images.length + 4 } } }
    })
    if (mediaTarget.kind === 'page') setDeck(current => ({ ...current, pages: (current.pages ?? []).map(page => page.id === mediaTarget.pageId ? { ...page, imageUrl: selection.url } : page) }))
    if (mediaTarget.kind === 'canvas-image') setDeck(current => ({ ...current, pages: (current.pages ?? []).map(page => {
      if (page.id !== mediaTarget.pageId) return page
      if (mediaTarget.imageId === 'background') return { ...page, imageUrl: selection.url }
      const images = page.canvasImages ?? []
      if (mediaTarget.imageId) return { ...page, canvasImages: images.map(image => image.id === mediaTarget.imageId ? { ...image, url: selection.url } : image) }
      const id = crypto.randomUUID()
      return { ...page, canvasImages: [...images, { id, url: selection.url, alt: 'Magazine image' }], layout: { ...page.layout, [id]: { x: 58, y: 20, width: 32, height: 54, z: (images.length + 4) } } }
    }) }))
    if (mediaTarget.kind === 'block') setDeck(current => ({ ...current, pages: (current.pages ?? []).map(page => page.id === mediaTarget.pageId ? { ...page, blocks: (page.blocks ?? []).map(block => block.id === mediaTarget.blockId && block.type === 'product' ? { ...block, imageUrl: selection.url } : block) } : page) }))
    if (mediaTarget.kind === 'featured') setDeck(current => ({ ...current, featuredContent: (current.featuredContent ?? []).map((item, index) => index === mediaTarget.index ? { ...item, coverUrl: selection.url } : item) }))
  }
  const openAuth = (mode: 'sign-in' | 'sign-up') => {
    setAuthMode(mode)
    setAuthError('')
    setAuthMessage('')
    setAuthOpen(true)
  }

  const closeAuth = () => {
    setAuthOpen(false)
    setAuthError('')
    setAuthMessage('')
  }

  const isPro = activePlan === 'pro' || activePlan === 'agency'
  const openProModal = () => { setPlanLimitNotice(''); setProModalOpen(true) }
  const openGenerateModal = () => {
    setGenerationFormat(deck.format ?? 'media-kit')
    setGenerationPageCount(Math.min(4, magazinePageLimit))
    setGenerationError('')
    setGenerateModalOpen(true)
  }
  const openMagazineLimitModal = () => {
    const notice = activePlan === 'agency'
      ? 'Agency magazines are limited to 50 pages. Split this issue into separate booklets or remove pages to continue.'
      : activePlan === 'pro'
        ? 'Upgrade to Agency (up to 50 pages) to build full-length magazines.'
        : 'Upgrade to Creator Pro (up to 20 pages) or Agency (up to 50 pages) to build full-length magazines.'
    setPlanLimitNotice(notice)
    setGenerateModalOpen(false)
    setProModalOpen(true)
  }
  const setDeckFormat = (format: DeckFormat) => setDeck(current => {
    if (format !== 'magazine') return { ...current, format }
    const existingPages = current.pages?.length ? current.pages : createStarterMagazinePages(current.name)
    const templates: MagazineTemplate[] = ['cover', 'editors-note', 'lookbook', 'feature', 'back-cover']
    const pages = existingPages.map((page, index) => ({ ...page, template: page.template ?? (index === 0 ? 'cover' : index === existingPages.length - 1 ? 'back-cover' : templates[index % templates.length]) }))
    return { ...current, format, pages }
  })
  const createNewDeck = () => {
    if (!isPro) { openProModal(); return }
    setDeck({ ...starterDeck })
    setGeneratedPitch('')
    setSavedSlug('')
    setActiveTab('edit')
    setStatus('A fresh deck is ready to customize.')
  }
  const addPage = () => {
    if (deck.format === 'magazine') {
      if ((deck.pages?.length ?? 0) >= magazinePageLimit) { openMagazineLimitModal(); return }
      setDeck(current => {
        const pages = [...(current.pages ?? [])]
        const newPage: MagazinePage = { id: crypto.randomUUID(), title: pages.length === 0 ? 'Cover Page' : 'New Story', content: '', template: pages.length === 0 ? 'cover' : 'feature' }
        const backCoverIndex = pages.findIndex(page => page.template === 'back-cover')
        if (backCoverIndex >= 0) pages.splice(backCoverIndex, 0, newPage)
        else pages.push(newPage)
        return { ...current, pages }
      })
      return
    }
    if (!isPro) { openProModal(); return }
    setDeck(current => ({ ...current, pages: [...(current.pages ?? []), { id: crypto.randomUUID(), title: `Page ${(current.pages?.length ?? 0) + 2}`, content: '' }] }))
  }
  const updateExtraPage = (id: string, key: 'title' | 'content', value: string) => {
    setDeck(current => ({ ...current, pages: (current.pages ?? []).map(page => page.id === id ? { ...page, [key]: value } : page) }))
  }
  const updateMagazinePage = (id: string, key: 'title' | 'content' | 'template' | 'imageUrl', value: string) => {
    setDeck(current => ({ ...current, pages: (current.pages ?? []).map(page => page.id === id ? { ...page, [key]: value } : page) }))
  }
  const moveMagazinePage = (index: number, direction: -1 | 1) => setDeck(current => {
    const pages = [...(current.pages ?? [])]
    const target = index + direction
    if (target < 0 || target >= pages.length) return current
    ;[pages[index], pages[target]] = [pages[target], pages[index]]
    return { ...current, pages }
  })
  const removeExtraPage = (id: string) => setDeck(current => ({ ...current, pages: (current.pages ?? []).filter(page => page.id !== id) }))

  useEffect(() => {
    if (purchasePlan && authInitialized && !user) openAuth('sign-in')
  }, [purchasePlan, authInitialized, user?.id])

  useEffect(() => {
    if (!proModalOpen) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !checkoutBusy) setProModalOpen(false)
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [proModalOpen, checkoutBusy])

  const beginPurchase = async (plan: BillingPlan) => {
    setCheckoutBusy(true)
    setCheckoutError('')
    try {
      const response = await fetch('/api/payments/checkout', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan }),
      })
      const result = await response.json().catch(() => null) as { checkoutUrl?: string; requiresAuth?: boolean; error?: string } | null
      if (response.status === 401 && result?.requiresAuth) {
        window.location.assign(`/dashboard?purchase=${plan}`)
        return
      }
      if (!response.ok || !result?.checkoutUrl) throw new Error(result?.error || 'Checkout could not be started. Please try again.')
      window.location.assign(result.checkoutUrl)
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : 'Checkout could not be started. Please try again.')
      setCheckoutBusy(false)
    }
  }
  const polishBio = async () => {
    if (!isPro) { openProModal(); return }
    setPolishing(true); setPolishError('')
    try {
      const response = await fetch('/api/polish', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bio: deck.bio, name: deck.name, niche: deck.niche }) })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      update('bio', result.bio)
      setPolishError('Bio polished ✨')
    } catch (error) { setPolishError(error instanceof Error ? error.message : 'Could not polish your bio.') }
    setPolishing(false)
  }
  const generateFullDeck = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const promptPageCount = Number(generationPrompt.match(/\b(\d+)\s*(?:-\s*)?pages?\b/i)?.[1] ?? 0)
    const requestedPageCount = Math.max(generationPageCount, promptPageCount)
    if (generationFormat === 'media-kit' && !isPro) { setGenerateModalOpen(false); openProModal(); return }
    if (generationFormat === 'magazine' && requestedPageCount > magazinePageLimit) { openMagazineLimitModal(); return }
    setGeneratingDeck(true)
    setGenerationError('')
    setGenerationStatus('')
    const audience = generationForm.audience.split(/[·,|]/).map((value) => value.trim()).filter(Boolean)
    const followers = audience[0]?.replace(/\s*followers?/i, '').trim() || deck.followers
    const views = audience[1]?.replace(/\s*(?:reach|views?)/i, '').trim() || '—'
    try {
      const response = await fetch('/api/generate-deck', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: generationForm.name, niche: generationForm.niche, followers, views, engagement: deck.engagement, location: deck.location, tone: generationForm.tone, format: generationFormat, pageCount: requestedPageCount, prompt: generationPrompt }),
      })
      const result = await response.json().catch(() => null)
      if (response.status === 403 && result?.reason === 'page-limit') {
        openMagazineLimitModal()
        setGenerationError(result.error || 'Your plan page limit has been reached.')
        return
      }
      if (response.status === 401) {
        setGenerateModalOpen(false)
        openAuth('sign-in')
        return
      }
      if (!response.ok) throw new Error(result?.error || 'We could not generate your deck. Please try again.')
      if (generationFormat === 'magazine') {
        if (!Array.isArray(result?.pages) || result.pages.length !== requestedPageCount) throw new Error('We could not generate the requested magazine pages. Please try again.')
        setDeck(current => ({ ...current, format: 'magazine', name: generationForm.name.trim(), niche: generationForm.niche.trim(), pages: result.pages, theme: typeof result.theme === 'string' ? result.theme : current.theme }))
      } else {
        if (typeof result?.bio !== 'string' || !Array.isArray(result?.packages) || result.packages.length !== 3 || !Array.isArray(result?.pillars) || result.pillars.length !== 3 || typeof result?.pitch !== 'string') throw new Error('We could not generate your full deck. Please try again.')
        setDeck(current => ({ ...current, format: 'media-kit', name: generationForm.name.trim(), niche: generationForm.niche.trim(), followers, views, bio: result.bio, packages: result.packages.join('\n'), pillars: result.pillars, pitch: result.pitch, theme: typeof result.theme === 'string' ? result.theme : current.theme }))
        setGeneratedPitch(result.pitch)
      }
      setPitchCopied(false)
      setGenerateModalOpen(false)
      setGenerationStatus('✨ Your custom deck is ready!')
      window.setTimeout(() => setGenerationStatus(''), 4000)
    } catch (error) {
      setGenerationError(error instanceof Error ? error.message : 'We could not generate your full deck. Please try again.')
    } finally {
      setGeneratingDeck(false)
    }
  }
  const saveDeck = async (content: Deck) => {
    if (!user) { openAuth('sign-in'); return null }
    setBusy(true)
    setStatus('')
    try {
      const slugPrefix = content.name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'creator'
      const slug = savedSlug || `${slugPrefix}-${crypto.randomUUID().slice(0, 6)}`
      const payload = { ...content, packages: content.packages.split('\n').filter(Boolean) }
      const response = await fetch('/api/decks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, content: payload }),
      })
      const result = await response.json().catch(() => ({})) as { slug?: string; error?: string; reason?: string }
      if (!response.ok || !result.slug) {
        if (response.status === 403 && (result.reason === 'feature-limit' || result.reason === 'page-limit')) {
          setPlanLimitNotice(result.error || 'This feature is not included with your current plan.')
          setProModalOpen(true)
          setStatus('')
        } else setStatus(result.error || 'Could not publish your deck. Please try again.')
        return null
      }
      setSavedSlug(result.slug)
      return result.slug
    } finally {
      setBusy(false)
    }
  }
  useEffect(() => {
    if (!user || !savedSlug) return
    const timeout = window.setTimeout(() => {
      void saveDeck(deck).then((slug) => {
        if (slug) setStatus('Photo styling saved to your live deck.')
      })
    }, 450)
    return () => window.clearTimeout(timeout)
  }, [deck.photoFrame, deck.photoSize, deck.photoFit, deck.photoUrl])

  const publishDeck = async () => {
    if (!user) { openAuth('sign-in'); return }
    const slug = await saveDeck(deck)
    if (slug) { setStatus('Your deck is live and ready to share.'); setActiveTab('share') }
  }
  const openShareTab = () => {
    if (!user) { openAuth('sign-in'); return }
    setActiveTab((current) => current === 'edit' ? 'share' : 'edit')
  }
  const shareUrl = typeof window !== 'undefined' ? `${window.location.origin}/d/${savedSlug || 'sofia-laurent'}` : `/d/${savedSlug || 'sofia-laurent'}`
  const copyLink = async () => { await navigator.clipboard.writeText(shareUrl); setCopied(true); window.setTimeout(() => setCopied(false), 1800) }
  const saveLuxuryPdf = async () => {
    const printWindow = window.open('about:blank', '_blank')
    if (!printWindow) { setStatus('Allow pop-ups to prepare your luxury PDF.'); return }
    printWindow.document.write('<title>Preparing your VibeDeck</title><p style="font:16px sans-serif;padding:32px">Preparing your luxury deck…</p>')
    const slug = await saveDeck(deck)
    if (slug) printWindow.location.href = `${window.location.origin}/d/${slug}?print=1`
    else printWindow.close()
  }
  const copyPitch = async () => {
    if (!user) {
      setStatus('Sign in to publish your deck link and copy your brand pitch.')
      openAuth('sign-in')
      return
    }
    setPitchCopying(true)
    try {
      const slug = await saveDeck(deck)
      if (!slug) return
      const deckUrl = `${window.location.origin}/d/${slug}`
      const text = `Subject: A creative partnership with ${deck.name}\n\nHi [Brand Team],\n\n${generatedPitch}\n\nMy VibeDeck media kit: ${deckUrl}\n\nBest,\n${deck.name}`
      await navigator.clipboard.writeText(text)
      setPitchCopied(true)
      setStatus('Your deck is live and the brand pitch is copied.')
      window.setTimeout(() => setPitchCopied(false), 2200)
    } catch {
      setStatus('We could not copy the pitch. Please check clipboard permissions and try again.')
    } finally {
      setPitchCopying(false)
    }
  }
  const field = (label: string, key: keyof Deck, value: string, multiline = false) => <div className="editor-field" key={key}><label htmlFor={`field-${key}`}>{label}</label>{multiline ? <textarea id={`field-${key}`} value={value} onChange={(event) => update(key, event.target.value)} /> : <input id={`field-${key}`} value={value} onChange={(event) => update(key, event.target.value)} />}</div>
  const previewStyle: React.CSSProperties & { '--deck-ink'?: string } = { ...(previewMode === 'mobile' ? { maxWidth: 390, margin: '0 auto', borderRadius: 18, overflow: 'hidden' } : {}), ...(deck.autoContrast === false ? { '--deck-ink': deck.textColor || '#111111' } : {}) }
  const activePreviewPage = deck.pages?.[previewPageIndex] ?? deck.pages?.[0]

  return <main className={`dashboard ${fullScreenPreview?'preview-mode-active':''}`}><header className="studio-topbar"><Link href="/" className="wordmark"><span className="brand-symbol">v.</span> vibedeck</Link><div className="studio-top-actions">{!user && <span>INSTANT PREVIEW · EXPLORE FREELY</span>}{!isPro && <button type="button" className="upgrade-pill" onClick={openProModal}>Explore plans</button>}{activePlan && <span className="plan-badge" role="status">{activePlan === 'agency' ? 'AGENCY' : 'CREATOR PRO'} ACTIVE</span>}{purchaseComplete && !activePlan && <span className="plan-pending" role="status">Confirming your payment…</span>}{purchasePlan && user && !activePlan && <button className="button button-dark" onClick={() => void beginPurchase(purchasePlan)} disabled={checkoutBusy}>{checkoutBusy ? 'Preparing checkout…' : `Continue to ${purchasePlan === 'agency' ? 'Agency' : 'Creator Pro'}`}</button>}{user ? <DashboardUserMenu onUpgrade={openProModal}/> : <button className="button button-outline" onClick={() => openAuth('sign-in')}>Log in / Sign up</button>}<button className="button button-dark" onClick={publishDeck} disabled={busy}>{busy ? <LoaderCircle size={13} className="spin"/> : null} {savedSlug ? 'Update deck' : 'Publish deck'} <ArrowRight size={13}/></button></div></header>{checkoutError && <p className="billing-error" role="alert">{checkoutError}</p>}
    <div className={`studio-layout ${fullScreenPreview?'preview-fullscreen':''}`}><aside className={`editor-panel ${deck.format === 'magazine' ? 'magazine-format' : ''}`}><div className="studio-heading"><div><h1>Your deck, your way.</h1><p>Make your first impression a little more you.</p></div><div className="studio-heading-actions"><div className="preview-controls" role="group" aria-label="Preview device"><button className={previewMode==='desktop'?'active':''} aria-pressed={previewMode==='desktop'} onClick={()=>setPreviewMode('desktop')}><Monitor size={12}/> Desktop</button><button className={previewMode==='mobile'?'active':''} aria-pressed={previewMode==='mobile'} onClick={()=>setPreviewMode('mobile')}><Smartphone size={12}/> Mobile</button></div><button type="button" className="full-screen-preview-button" onClick={()=>setFullScreenPreview(true)}><Eye size={14}/> Full-Screen Preview</button><button className="button button-outline" style={{padding:'8px 10px',fontSize:8}} onClick={openShareTab}>{activeTab==='edit'?'Share & track':'Edit deck'}</button></div></div>
      <div className="deck-format-switcher" role="group" aria-label="Choose deck format"><button type="button" className={(deck.format??'media-kit')==='media-kit'?'active':''} aria-pressed={(deck.format??'media-kit')==='media-kit'} onClick={()=>setDeckFormat('media-kit')}>Media Kit</button><button type="button" className={deck.format==='magazine'?'active':''} aria-pressed={deck.format==='magazine'} onClick={()=>setDeckFormat('magazine')}>Digital Magazine / Booklet</button></div>
      <button className="full-deck-button" onClick={openGenerateModal} disabled={generatingDeck || busy} aria-busy={generatingDeck} aria-label="Generate a media kit or digital magazine with AI">{generatingDeck?<LoaderCircle size={16} className="spin"/>:<Sparkles size={16} aria-hidden="true"/>}{generatingDeck?'Building your deck…':'Generate Full Deck with AI'}</button>{generationStatus&&<p className="generation-status" role="status" aria-live="polite">{generationStatus}</p>}
      <div className="studio-locked-actions"><button type="button" className="studio-locked-action" onClick={addPage}>{deck.format==='magazine'?'+ Add Magazine Page':'+ Add Page / Multi-Tab Site'}</button><button type="button" className="studio-locked-action" onClick={createNewDeck}>+ Create New Deck</button></div>{deck.format==='magazine'?<MagazineEditor pages={deck.pages??[]} limit={magazinePageLimit} plan={activePlan} onAdd={addPage} onUpdate={updateMagazinePage} onMove={moveMagazinePage} onRemove={removeExtraPage} onAddBlock={addMagazineBlock} onUpdateBlock={updateMagazineBlock} onRemoveBlock={removeMagazineBlock} onChooseImage={(pageId,blockId)=>openMediaPicker(blockId?{kind:'block',pageId,blockId}:{kind:'page',pageId})} onAddImage={pageId=>openMediaPicker({kind:'canvas-image',pageId})}/>:isPro && (deck.pages?.length ?? 0) > 0 && <div className="editor-group"><div className="editor-group-head"><h2>ADDITIONAL PAGES</h2><span>PRO MULTI-TAB SITE</span></div>{deck.pages?.map((page,index)=><section className="editor-extra-page" key={page.id}><label htmlFor={`page-title-${page.id}`}>Page {index+2} title<input id={`page-title-${page.id}`} maxLength={80} value={page.title} onChange={event=>updateExtraPage(page.id,'title',event.target.value)}/></label><label htmlFor={`page-content-${page.id}`}>Page story<textarea id={`page-content-${page.id}`} maxLength={3000} value={page.content} onChange={event=>updateExtraPage(page.id,'content',event.target.value)}/></label><RichPageBlocks page={page} onAdd={addMagazineBlock} onUpdate={updateMagazineBlock} onRemove={removeMagazineBlock} onChooseImage={(pageId,blockId)=>openMediaPicker({kind:'block',pageId,blockId})} onChoosePageImage={(pageId)=>openMediaPicker({kind:'page',pageId})}/><button type="button" className="page-remove" onClick={()=>removeExtraPage(page.id)}>Remove page</button></section>)}</div>}<div className="editor-group"><div className="editor-group-head"><h2>01 — THE LOOK</h2><span>COLOR, TYPE & INK</span></div><div className="theme-picker" aria-label="Choose a deck color canvas">{themes.map(({id,name})=><button type="button" key={id} className={`theme-choice ${deck.theme===id?'active':''}`} aria-pressed={deck.theme===id} onClick={()=>update('theme',id)}><span className={`theme-swatch ${id}`} aria-hidden="true"/>{name}</button>)}</div><div className="look-control-block"><div className="look-control-title"><span>Typography &amp; Writing Style</span><small>10 SIGNATURE FONTS</small></div><div className="typography-picker" role="group" aria-label="Typography and writing style">{typographyStyles.map(({id,name})=><button key={id} type="button" className={`typography-choice ${deck.typography===id?'active':''}`} aria-pressed={deck.typography===id} onClick={()=>update('typography',id)}>{name}</button>)}</div><label className="bold-toggle"><input type="checkbox" checked={Boolean(deck.boldHeadings)} onChange={event=>setDeck(current=>({...current,boldHeadings:event.target.checked}))}/><span>Bold Headings</span><small>Mix bold weight with any font style</small></label></div><div className="look-control-block photo-studio"><div className="look-control-title"><span>Photo Frame &amp; Size</span><small>PORTRAIT STYLING</small></div><div className="photo-upload-box"><ImagePlus size={19} aria-hidden="true"/><strong>Profile photo</strong><span>Choose an image for your media kit cover.</span><button type="button" onClick={()=>openMediaPicker({kind:'profile'})}>Add media</button>{deck.photoUrl&&<button className="photo-reset" type="button" onClick={()=>setDeck(current=>({...current,photoUrl:undefined}))}>Reset to Sample Photo</button>}</div><span className="photo-control-label">Frame shape</span><div className="photo-frame-options" role="group" aria-label="Photo frame shape">{photoFrameOptions.map(({id,name})=><button key={id} type="button" className={`photo-frame-option ${deck.photoFrame===id?'active':''}`} aria-pressed={deck.photoFrame===id} onClick={()=>setDeck(current=>({...current,photoFrame:id}))}><span className={`photo-frame-icon frame-icon-${id}`} aria-hidden="true"><i/></span><span>{name}</span></button>)}</div><span className="photo-control-label">Photo size</span><div className="photo-size-options" role="group" aria-label="Photo size">{photoSizeOptions.map(({id,name,desc})=><button key={id} type="button" className={`photo-size-option ${deck.photoSize===id?'active':''}`} aria-pressed={deck.photoSize===id} onClick={()=>setDeck(current=>({...current,photoSize:id}))}><strong>{name}</strong><small>{desc}</small></button>)}</div><span className="photo-control-label">Focus position</span><div className="photo-fit-options" role="group" aria-label="Focus position">{photoFitOptions.map(({id,name,desc})=><button key={id} type="button" className={`photo-fit-option ${deck.photoFit===id?'active':''}`} aria-pressed={deck.photoFit===id} title={desc} onClick={()=>setDeck(current=>({...current,photoFit:id}))}>{name}</button>)}</div></div><div className="look-control-block"><div className="look-control-title"><span>Text Color</span><label className="auto-contrast-toggle"><input type="checkbox" checked={deck.autoContrast!==false} onChange={event=>setDeck(current=>({...current,autoContrast:event.target.checked}))}/> Auto Contrast</label></div><div className="ink-presets" role="group" aria-label="Text color presets">{inkPresets.map(({label,value})=><button key={value} type="button" className={`ink-preset ${deck.textColor===value&&deck.autoContrast===false?'active':''}`} style={{backgroundColor:value}} aria-label={label} aria-pressed={deck.textColor===value&&deck.autoContrast===false} onClick={()=>{setDeck(current=>({...current,textColor:value,autoContrast:false}))}}/>)}</div><label className="custom-ink-picker">Custom ink<input type="color" value={deck.textColor||'#111111'} onChange={event=>{setDeck(current=>({...current,textColor:event.target.value,autoContrast:false}))}}/></label></div></div>
      {activeTab==='edit'?<><div className="editor-group"><div className="editor-group-head"><h2>02 — YOUR STORY</h2><span>THE HUMAN BEHIND THE HANDLE</span></div>{field('Creator / brand name','name',deck.name)}{field('Niche tagline','niche',deck.niche)}<div className="editor-field"><label htmlFor="field-bio">A short introduction</label><textarea id="field-bio" value={deck.bio} onChange={event=>update('bio',event.target.value)}/><button className="ai-polish" onClick={polishBio} disabled={polishing}>{polishing?<LoaderCircle size={12} className="spin"/>:<Sparkles size={12}/>} {polishing?'Finding the right words':'AI polish bio'}</button>{polishError&&<small className="auth-error">{polishError}</small>}</div></div>
      <div className="editor-group"><div className="editor-group-head"><h2>03 — THE NUMBERS</h2><span>AUDIENCE AT A GLANCE</span></div><div className="field-grid">{field('Followers','followers',deck.followers)}{field('Average views','views',deck.views)}{field('Engagement rate','engagement',deck.engagement)}{field('Top audience','location',deck.location)}</div></div>
      <div className="editor-group"><div className="editor-group-head"><h2>04 — THE OFFER</h2><span>LET THEM PICTURE IT</span></div>{field('Collaboration packages','packages',deck.packages,true)}</div>
      <div className="editor-group"><div className="editor-group-head"><h2>05 — DISPLAY CURRENCY</h2><span>CONVERT USD PACKAGE RATES</span></div><CurrencySwitcher value={deck.currency ?? 'USD'} onChange={(currency) => setDeck((current) => ({ ...current, currency }))}/><small className="showcase-hint">Conversions use indicative exchange rates.</small></div>
      <DeckShowcaseEditor brands={deck.brands ?? []} featured={deck.featuredContent ?? []} onBrandsChange={(brands) => setDeck((current) => ({ ...current, brands }))} onFeaturedChange={(featuredContent) => setDeck((current) => ({ ...current, featuredContent }))} onChooseCover={(index)=>openMediaPicker({kind:'featured',index})}/>
      <BrandPitchWriter deck={deck} deckUrl={savedSlug ? shareUrl : ''} isPro={isPro} onLocked={openProModal}/>
      {generatedPitch&&<article className="pitch-card" aria-labelledby="pitch-card-title"><div className="pitch-card-heading"><span>BRAND OUTREACH</span><span className="pitch-ready-dot" aria-hidden="true"/></div><h3 id="pitch-card-title">Ready-to-Send Brand Pitch</h3><p>{generatedPitch}</p><div className="pitch-link-preview">{savedSlug?shareUrl:'Your published VibeDeck link is added when you copy the pitch.'}</div><button type="button" className="pitch-copy-button" onClick={()=>void copyPitch()} disabled={pitchCopying||busy}>{pitchCopying?<LoaderCircle size={13} className="spin"/>:<Copy size={13}/>} {pitchCopied?'Pitch copied':'Copy Pitch Email / DM'}</button></article>}
      <div className="editor-group"><div className="editor-group-head"><h2>06 — SAY HELLO</h2><span>MAKE IT EASY TO REACH YOU</span></div>{field('Contact email','email',deck.email)}{field('WhatsApp (optional)','whatsapp',deck.whatsapp)}</div></>:<div className="editor-group"><div className="editor-group-head"><h2>YOUR LINK IS READY</h2><span>SHARE IT WITH A BRAND</span></div><p style={{fontSize:10,color:'#827d75',lineHeight:1.7}}>Publish your deck to get a permanent link. Your page stays yours, and you&apos;ll see when brands stop by.</p><button className="button button-dark" style={{width:'100%',marginTop:10}} onClick={publishDeck}>{savedSlug?'Update live deck':'Publish deck'} <ArrowRight size={13}/></button></div>}</aside>
      <section className="studio-preview"><div className="preview-toolbar"><span>LIVE PREVIEW <i style={{display:'inline-block',width:5,height:5,borderRadius:'50%',background:'#62a37a',marginLeft:7,verticalAlign:'middle'}}/></span><div className="preview-controls"><button className={previewMode==='desktop'?'active':''} aria-pressed={previewMode==='desktop'} onClick={()=>setPreviewMode('desktop')}><Monitor size={12}/> Desktop</button><button className={previewMode==='mobile'?'active':''} aria-pressed={previewMode==='mobile'} onClick={()=>setPreviewMode('mobile')}><Smartphone size={12}/> Mobile</button>{deck.format==='magazine'&&<button type="button" onClick={()=>{const targetPage=activePreviewPage??deck.pages?.[0];if(targetPage)openMediaPicker({kind:'canvas-image',pageId:targetPage.id})}}><ImagePlus size={12}/> Add Image</button>}{fullScreenPreview&&<button type="button" onClick={()=>setFullScreenPreview(false)}>Exit full screen</button>}</div></div>{activeTab==='edit'?<div className={`deck-preview ${deck.theme} font-${deck.typography||'vogue'} ${deck.boldHeadings?'bold-headings':''}`} style={previewStyle}>{deck.format==='magazine'?<MagazineReader pages={deck.pages??[]} isFree={!isPro} previewMode={previewMode} editable onPageChange={updatedPage=>setDeck(current=>({...current,pages:(current.pages??[]).map(page=>page.id===updatedPage.id?updatedPage:page)}))} onAddImage={(pageId,imageId)=>openMediaPicker({kind:'canvas-image',pageId,imageId})} onDeleteBlock={removeMagazineBlock}/>:<><MediaKitCanvas deck={deck} editable previewMode={previewMode} onChange={patch=>setDeck(current=>({...current,...patch}))} onAddImage={(imageId,asBackground)=>openMediaPicker(asBackground?{kind:'kit-background'}:{kind:'kit-image',imageId})}/><div className="media-kit-legacy-preview"><div className="deck-preview-head"><span>{deck.name.toUpperCase()}</span><span>MEDIA KIT · 2026</span></div><div className={`deck-preview-hero ${deck.photoFrame==='banner'?'frame-banner':''} size-${deck.photoSize||'standard'}`}>{deck.photoFrame==='banner'&&<div className={`preview-banner photo-fit-${deck.photoFit||'face'}`}><Image src={deck.photoUrl||"/images/creator-editorial.png"} alt="Creator portrait banner preview" fill sizes="500px" unoptimized={Boolean(deck.photoUrl)}/></div>}<div><span className="preview-kicker">{deck.niche.toUpperCase()}</span><h2>{deck.name}</h2><p>{deck.bio}</p></div><div className={`preview-portrait photo-change-target frame-${deck.photoFrame||'rounded'} photo-size-${deck.photoSize||'standard'} photo-fit-${deck.photoFit||'face'}`} role="button" tabIndex={0} aria-label="Change profile photo" onClick={()=>openMediaPicker({kind:'profile'})} onKeyDown={(event)=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();openMediaPicker({kind:'profile'})}}}><Image src={deck.photoUrl||"/images/creator-editorial.png"} alt="Creator portrait preview" fill priority sizes="230px" unoptimized={Boolean(deck.photoUrl)}/><span className="photo-change-badge">Change Photo</span></div></div>{deck.pages?.length && activePreviewPage ? <section className="dashboard-preview-pages public-extra-pages" aria-label="Additional pages in live preview"><div className="public-page-tabs" role="tablist" aria-label="Preview pages">{deck.pages.map((page,index)=><button key={page.id} type="button" role="tab" id={`dashboard-page-tab-${page.id}`} aria-controls={`dashboard-page-panel-${page.id}`} aria-selected={activePreviewPage.id===page.id} onClick={()=>setPreviewPageIndex(index)}>{page.title || `Page ${index+2}`}</button>)}</div><article role="tabpanel" id={`dashboard-page-panel-${activePreviewPage.id}`} aria-labelledby={`dashboard-page-tab-${activePreviewPage.id}`}><h2>{activePreviewPage.title}</h2>{activePreviewPage.imageUrl&&<Image src={activePreviewPage.imageUrl} alt={`${activePreviewPage.title} artwork preview`} width={640} height={360} unoptimized/>}<p>{activePreviewPage.content || 'Add a story for this page.'}</p>{activePreviewPage.blocks?.map(block=><MagazineBlockView key={block.id} block={block}/>)}</article></section> : null}<div className="deck-preview-stats"><div><span>COMMUNITY</span><strong>{deck.followers}</strong></div><div><span>AVG. REACH</span><strong>{deck.views}</strong></div><div><span>ENGAGEMENT</span><strong>{deck.engagement}</strong></div><div><span>TOP AUDIENCE</span><strong style={{fontSize:13}}>{deck.location.split(' · ')[0]}</strong></div></div>{deck.pillars?.length?<div className="deck-pillar-list" aria-label="Signature content pillars">{deck.pillars.map((pillar,index)=><span key={`${pillar}-${index}`}>{pillar}</span>)}</div>:null}{deck.brands?.length ? <div className="preview-brands"><span>PAST PARTNERSHIPS</span><div className="preview-brand-list">{deck.brands.map((brand) => <b key={brand}>{brand}</b>)}</div></div> : null}{deck.featuredContent?.some((item) => item.title || item.coverUrl) && <div className="preview-featured-grid">{deck.featuredContent.filter((item) => item.title || item.coverUrl).map((item,index)=><div className="preview-featured-item" key={`${item.title}-${index}`}>{item.coverUrl?<Image src={item.coverUrl} alt={item.title?`${item.title} cover preview`:'Featured content cover preview'} fill sizes="140px" unoptimized/>:<span>FEATURED</span>}<small>{item.views || item.title}</small></div>)}</div>}<div className="preview-offer"><div><span>LET&apos;S MAKE SOMETHING</span><strong>{deck.packages.split('\n')[0].replace(/\s*[—-]\s*\$[\d,.]+/, '')}</strong></div><b>{(()=>{const price=deck.packages.split('\n')[0].match(/\$\s*([\d,.]+)/)?.[1];return price?formatDeckPrice(Number(price.replace(/,/g,'')),deck.currency??'USD'):'Let’s talk'})()}</b></div><a className="preview-contact" href={`mailto:${deck.email}`}>Partner with {deck.name.split(' ')[0]} <ArrowRight size={12} style={{display:'inline',marginLeft:8}}/></a></div></>}</div>:<div className="share-view"><h2>One link. A much better introduction.</h2><p>Your live deck is ready to share. Every view is recorded here.</p><div className="share-link"><span>{shareUrl}</span><button onClick={copyLink}><Copy size={13}/>{copied?'Copied':'Copy link'}</button></div><button className="button button-dark" onClick={publishDeck}><ExternalLink size={13}/>{savedSlug?'Update your live deck':'Publish your deck'}</button><ExportEventKit url={savedSlug?shareUrl:''} onSavePdf={()=>void saveLuxuryPdf()}/><div className="view-feed"><h3><Eye size={13} style={{display:'inline',marginRight:7}}/> {savedSlug?'RECENT BRAND VIEWS':'SAMPLE BRAND VIEWS · DEMO'}</h3>{savedSlug&&<span className="deck-views-badge">{savedViewCount.toLocaleString()} deck views</span>}{savedSlug?<><p className="view-total"><strong>{savedViewCount.toLocaleString()}</strong> total views</p>{savedViews.length?savedViews.map((view,index)=><div className="view-event" key={`${view.viewed_at}-${index}`}><span><Eye size={12} style={{display:'inline',marginRight:7}}/>{view.source==='mobile'?'Mobile':'Desktop'} visit</span><span>{new Date(view.viewed_at).toLocaleString()}</span></div>):<p style={{fontSize:10,color:'#827d75'}}>No views yet. Share your deck and the first visit will appear here.</p>}</>:recentViews.map((view,index)=><div className="view-event" key={`${view.city}-${index}`}><span><Eye size={12} style={{display:'inline',marginRight:7}}/>{view.city} · {view.device}</span><span>{view.when}</span></div>)}</div><div className="view-feed"><h3><Send size={13} style={{display:'inline',marginRight:7}}/> BRAND INQUIRIES</h3>{savedInquiries.length?savedInquiries.map(inquiry=><article className="view-event" key={inquiry.id} style={{display:'block'}}><strong style={{fontSize:10}}>{inquiry.brand_name}</strong><a href={`mailto:${inquiry.email}`} style={{display:'block',fontSize:9,color:'#967439',marginTop:3}}>{inquiry.email}</a><p style={{fontSize:10,lineHeight:1.7,color:'#77736d',margin:'8px 0 3px'}}>{inquiry.message}</p>{(inquiry.package_name||inquiry.campaign_timeline)&&<div className="inquiry-booking-details">{inquiry.package_name&&<span><b>Package</b>{inquiry.package_name}</span>}{inquiry.campaign_timeline&&<span><b>Timeline</b>{inquiry.campaign_timeline}</span>}</div>}<small style={{fontSize:8,color:'#99948c'}}>{new Date(inquiry.created_at).toLocaleString()}</small></article>):<p style={{fontSize:10,color:'#827d75'}}>Brand notes sent through your public deck will appear here.</p>}</div></div>}{status&&<div role="status" style={{maxWidth:830,margin:'12px auto',fontSize:10,color:status.includes('Could not')?'#a63c34':'#527c5d'}}>{status}</div>}</section></div>
    {generationStatus&&<div className="generation-toast" role="status" aria-live="polite">{generationStatus}</div>}
    <CreativeDirectorChat mode="drawer" deck={deck} onApply={applyAssistantDeck} open={assistantOpen} onToggle={()=>{if(!isPro){openProModal();return}setAssistantOpen((current)=>!current)}}/>
    <MediaPicker open={mediaPickerOpen} plan={activePlan} onClose={()=>setMediaPickerOpen(false)} onSignIn={()=>openAuth('sign-in')} onSelect={applyMediaSelection} onUpgrade={(message)=>{setPlanLimitNotice(message);setMediaPickerOpen(false);setProModalOpen(true)}}/>
    {generateModalOpen&&<div className="inquiry-overlay generator-overlay" onClick={event=>{if(event.target===event.currentTarget&&!generatingDeck)setGenerateModalOpen(false)}}><section className="generator-panel" role="dialog" aria-modal="true" aria-labelledby="generator-title"><button type="button" className="generator-close" aria-label="Close deck generator" onClick={()=>setGenerateModalOpen(false)} disabled={generatingDeck}>×</button><span className="eyebrow">A DECK THAT SOUNDS LIKE YOU</span><h2 id="generator-title">Build your custom deck</h2><p>Share a few details. Your story, stats, packages, and palette will update together.</p><CreativeDirectorChat mode="embedded" deck={deck} onApply={applyAssistantDeck}/><form className="generator-form" onSubmit={generateFullDeck}><label htmlFor="generator-format">Deck format<select id="generator-format" value={generationFormat} onChange={event=>setGenerationFormat(event.target.value as DeckFormat)}><option value="media-kit">Media Kit</option><option value="magazine">Digital Magazine / Booklet</option></select></label>{generationFormat==='magazine'&&<label htmlFor="generator-page-count">Number of magazine pages<input id="generator-page-count" type="number" min={1} required value={generationPageCount} onChange={event=>setGenerationPageCount(Number(event.target.value))}/><small>Your plan includes up to {magazinePageLimit} pages.</small></label>}<label htmlFor="generator-prompt">Creative brief<textarea id="generator-prompt" maxLength={1200} value={generationPrompt} onChange={event=>setGenerationPrompt(event.target.value)} placeholder={generationFormat==='magazine'?"Describe the issue, audience, visual mood, products, and story you want to tell.":"Describe the story, voice, audience, or brand feeling for your media kit."}/></label><label htmlFor="generator-name">Name / Brand<input id="generator-name" value={generationForm.name} maxLength={100} required onChange={event=>setGenerationForm(current=>({...current,name:event.target.value}))} autoFocus/></label><label htmlFor="generator-niche">Niche<input id="generator-niche" value={generationForm.niche} maxLength={120} placeholder="Beauty, Food, Tech, Fitness" required onChange={event=>setGenerationForm(current=>({...current,niche:event.target.value}))}/></label><label htmlFor="generator-audience">Follower Count / Reach<input id="generator-audience" value={generationForm.audience} maxLength={80} placeholder="125K followers · 40K reach" required onChange={event=>setGenerationForm(current=>({...current,audience:event.target.value}))}/><small>Enter both metrics separated by a dot, comma, or pipe when available.</small></label><label htmlFor="generator-tone">Tone<select id="generator-tone" value={generationForm.tone} onChange={event=>setGenerationForm(current=>({...current,tone:event.target.value}))}><option>Editorial Luxury</option><option>Bold &amp; Modern</option><option>Warm &amp; Friendly</option></select></label>{generationError&&<p className="generator-error" role="alert">{generationError}</p>}<div className="generator-actions"><button type="button" className="button button-outline" onClick={()=>setGenerateModalOpen(false)} disabled={generatingDeck}>Cancel</button><button type="submit" className="button button-dark" disabled={generatingDeck}>{generatingDeck?<LoaderCircle size={14} className="spin"/>:<Sparkles size={14}/>} {generatingDeck?'Building your deck…':'Generate my deck'}</button></div></form></section></div>}
    {proModalOpen&&<div className="inquiry-overlay pro-unlock-overlay" onClick={event=>{if(event.target===event.currentTarget)setProModalOpen(false)}}><section className="pro-unlock-panel billing-plans-panel" role="dialog" aria-modal="true" aria-labelledby="pro-unlock-title" aria-describedby="billing-plans-description"><button type="button" className="pro-unlock-close" aria-label="Close billing and plans dialog" onClick={()=>setProModalOpen(false)}>×</button><span className="pro-unlock-eyebrow">VIBEDECK MEMBERSHIP</span><h2 id="pro-unlock-title">Choose your next chapter.</h2><p id="billing-plans-description">Start free, or unlock more room to create. Change plans whenever your work grows.</p>{planLimitNotice&&<p className="magazine-upgrade-banner" role="alert">{planLimitNotice}</p>}<div className="billing-plans-grid"><article className={`billing-plan-card ${!activePlan?'billing-plan-current':''}`}><span className="billing-plan-label">A GOOD PLACE TO BEGIN</span><h3>Free</h3><div className="billing-plan-price"><strong>$0</strong><span>/ month</span></div><p>Everything you need to publish your first creator deck.</p>{user?<button type="button" className="billing-plan-button billing-plan-button-secondary" onClick={()=>{if(!activePlan)setProModalOpen(false)}} disabled={Boolean(activePlan)}>{!activePlan?'Join free':'Included with VibeDeck'}</button>:<button type="button" className="billing-plan-button billing-plan-button-secondary" onClick={()=>openAuth('sign-up')}>Join free</button>}<ul><li>One interactive deck</li><li>Up to 4 magazine pages</li><li>Your own shareable link</li><li>Basic view analytics</li></ul></article><article className={`billing-plan-card billing-plan-featured ${activePlan==='pro'?'billing-plan-current':''}`}><span className="billing-plan-label">FOR YOUR NEXT CHAPTER</span><h3>Creator Pro</h3><div className="billing-plan-price"><strong>$15</strong><span>/ month</span></div><p>Build, polish, and share without limits. 7-day free trial, then $15/month.</p><button type="button" className="billing-plan-button billing-plan-button-primary" onClick={()=>void beginPurchase('pro')} disabled={checkoutBusy||activePlan==='pro'||activePlan==='agency'}>{checkoutBusy?<LoaderCircle size={14} className="spin"/>:null}{activePlan==='pro'?'Current plan':activePlan==='agency'?'Included in Agency':checkoutBusy?'Preparing checkout…':'Choose Creator Pro'}</button><ul><li>Up to 20 magazine pages and multi-tab sites</li><li>AI Creative Director and deck generation</li><li>Brand pitches and bio polish</li><li>Live view alerts, no watermark</li></ul></article><article className={`billing-plan-card ${activePlan==='agency'?'billing-plan-current':''}`}><span className="billing-plan-label">FOR TEAMS &amp; COLLECTIVES</span><h3>Agency</h3><div className="billing-plan-price"><strong>$39</strong><span>/ month</span></div><p>One shared studio for every collaboration.</p><button type="button" className="billing-plan-button billing-plan-button-secondary" onClick={()=>void beginPurchase('agency')} disabled={checkoutBusy||activePlan==='agency'}>{checkoutBusy?<LoaderCircle size={14} className="spin"/>:null}{activePlan==='agency'?'Current plan':checkoutBusy?'Preparing checkout…':'Choose Agency'}</button><ul><li>Everything in Creator Pro</li><li>Up to 50 magazine pages</li><li>Up to 10 creator and brand decks</li><li>Custom studio colors</li><li>Priority support</li></ul></article></div><small className="pro-unlock-footnote">Secure checkout by Dodo Payments. Cancel anytime.</small>{checkoutError&&<p className="billing-error" role="alert">{checkoutError}</p>}</section></div>}
    {authOpen&&<div className="inquiry-overlay auth-overlay" onClick={event=>{if(event.target===event.currentTarget)closeAuth()}}><section className="auth-panel" role="dialog" aria-modal="true" aria-labelledby="auth-title" style={{margin:0,position:'relative'}}><button type="button" aria-label="Close authentication dialog" onClick={closeAuth} className="auth-close">×</button><span className="eyebrow">A BETTER FIRST INTRODUCTION</span><div className="auth-tabs" role="group" aria-label="Choose an account action"><button type="button" aria-pressed={authMode==='sign-in'} onClick={()=>{setAuthMode('sign-in');setAuthError('');setAuthMessage('')}}>Sign in</button><button type="button" aria-pressed={authMode==='sign-up'} onClick={()=>{setAuthMode('sign-up');setAuthError('');setAuthMessage('')}}>Create account</button></div><h2 id="auth-title">{authMode==='sign-up'?'Your next chapter starts here.':'Welcome back.'}</h2><p>{authMode==='sign-up'?'Create a free account to publish and track your deck.':'Sign in to edit your creator deck.'}</p><button type="button" className="auth-provider-button" onClick={() => void handleGoogleSignIn()} disabled={busy}><span className="google-mark" aria-hidden="true">G</span> Continue with Google</button><div className="auth-divider" aria-hidden="true"><span>or use email</span></div><form onSubmit={handleAuthSubmit}><label htmlFor="auth-email">Email<input id="auth-email" type="email" value={email} onChange={event=>setEmail(event.target.value)} required autoComplete="email"/></label><label htmlFor="auth-password">Password<span className="auth-password-control"><input id="auth-password" type={showPassword?'text':'password'} value={password} maxLength={72} onChange={event=>setPassword(event.target.value)} required minLength={authMode==='sign-up'?12:1} autoComplete={authMode==='sign-up'?'new-password':'current-password'} aria-describedby={authMode==='sign-up'?'auth-password-help':undefined}/><button type="button" className="auth-password-toggle" aria-label={showPassword?'Hide password':'Show password'} aria-pressed={showPassword} onClick={()=>setShowPassword(current=>!current)}>{showPassword?<EyeOff size={15}/>:<Eye size={15}/>}</button></span>{authMode==='sign-up'&&<small id="auth-password-help">At least 12 characters. Passwords are stored securely and never emailed.</small>}</label>{authMode==='sign-up'&&<label htmlFor="auth-confirm-password">Confirm password<span className="auth-password-control"><input id="auth-confirm-password" type={showConfirmPassword?'text':'password'} value={confirmPassword} maxLength={72} onChange={event=>setConfirmPassword(event.target.value)} required autoComplete="new-password" aria-invalid={passwordMismatch} aria-describedby={passwordMismatch?'auth-password-mismatch':undefined}/><button type="button" className="auth-password-toggle" aria-label={showConfirmPassword?'Hide confirm password':'Show confirm password'} aria-pressed={showConfirmPassword} onClick={()=>setShowConfirmPassword(current=>!current)}>{showConfirmPassword?<EyeOff size={15}/>:<Eye size={15}/>}</button></span>{passwordMismatch&&<small id="auth-password-mismatch" className="auth-password-mismatch" role="alert">Passwords do not match</small>}</label>}{authMode==='sign-in'&&<button type="button" className="auth-reset-link" onClick={()=>void handlePasswordReset()} disabled={busy}>Forgot password?</button>}<button type="submit" disabled={busy||(authMode==='sign-up'&&(password.length<12||password!==confirmPassword))}>{busy?'Please wait…':authMode==='sign-up'?'Create account':'Sign in'}</button></form>{authError&&<p className="auth-error" role="alert">{authError}</p>}{authMessage&&<p className="auth-message" role="status" aria-live="polite">{authMessage}</p>}<button type="button" className="auth-switch" onClick={closeAuth}>Explore without an account</button></section></div>}</main>
}
