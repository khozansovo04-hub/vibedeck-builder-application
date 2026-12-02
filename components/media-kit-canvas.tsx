'use client'

import { useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import Image from 'next/image'
import { ArrowDown, ArrowUp, Copy, ImagePlus, RotateCcw, Trash2 } from 'lucide-react'
import type { DeckFormat, MagazineLayout, MediaKitCanvasImage, MagazinePage } from '@/lib/magazine'
import { formatDeckPrice, type DeckCurrency } from '@/lib/currency'

type CanvasDeck = { name: string; niche: string; bio: string; followers: string; views: string; engagement: string; location: string; packages: string[] | string; currency?: DeckCurrency; photoFrame?: 'arch' | 'circle' | 'rounded' | 'sharp' | 'pill' | 'banner' | 'oval' | 'diamond' | 'hexagon' | 'angled' | 'polaroid' | 'wave'; photoFit?: 'face' | 'center' | 'contain'; pillars?: string[]; brands?: string[]; featuredContent?: { title: string; platform: string; views: string; coverUrl: string; url: string }[]; photoUrl?: string; format?: DeckFormat; pages?: MagazinePage[]; canvasLayout?: Record<string, MagazineLayout>; canvasImages?: MediaKitCanvasImage[]; canvasTextValues?: Record<string, string>; canvasTextItems?: { id: string; text: string }[]; canvasBackgroundUrl?: string; photoSize?: 'mini' | 'compact' | 'medium' | 'standard' | 'large' | 'hero' | 'monumental' | 'full' }
type CanvasPatch = Partial<Omit<CanvasDeck, 'packages'>> & { packages?: string }
type Props = {
  deck: CanvasDeck
  editable?: boolean
  previewMode?: 'desktop' | 'mobile'
  onChange?: (patch: CanvasPatch) => void
  onAddImage?: (imageId?: string, asBackground?: boolean) => void
}
type CanvasItem = { id: string; kind: 'text' | 'stat' | 'image' | 'package' | 'featured'; layout?: MagazineLayout; value?: string; field?: keyof CanvasDeck; label?: string; labelId?: string; image?: MediaKitCanvasImage; featuredIndex?: number; featuredKey?: 'title' | 'platform' | 'views'; packageIndex?: number }
type DragState = { id: string; mode: 'move' | 'resize'; anchor: string; startX: number; startY: number; rect: DOMRect; layout: MagazineLayout }

const photoSizeScale = { mini: 0.55, compact: 0.72, medium: 0.88, standard: 1, large: 1.15, hero: 1.3, monumental: 1.45, full: 1.65 } as const
const defaults: Record<string, MagazineLayout> = {
  text: { x: 8, y: 25, width: 42, height: 7, z: 5 },
  niche: { x: 6, y: 6, width: 48, height: 5, z: 4 },
  name: { x: 6, y: 12, width: 55, height: 9, z: 4 },
  tagline: { x: 6, y: 22, width: 45, height: 6, z: 4 },
  photo: { x: 63, y: 6, width: 31, height: 26, z: 3 },
  bioHeading: { x: 6, y: 34, width: 35, height: 5, z: 4 },
  bio: { x: 6, y: 40, width: 86, height: 12, z: 4 },
  statsHeading: { x: 6, y: 54, width: 40, height: 5, z: 4 },
  stats: { x: 6, y: 60, width: 20, height: 9, z: 4 },
  packagesHeading: { x: 6, y: 72, width: 80, height: 5, z: 4 },
  package: { x: 6, y: 78, width: 88, height: 5, z: 4 },
  featuredHeading: { x: 6, y: 84, width: 60, height: 5, z: 4 },
  brandHeading: { x: 6, y: 91, width: 38, height: 4, z: 4 },
  brand: { x: 6, y: 95, width: 24, height: 4, z: 4 },
  image: { x: 69, y: 35, width: 23, height: 19, z: 4 },
  featured: { x: 6, y: 89, width: 25, height: 7, z: 5 },
  background: { x: 0, y: 0, width: 100, height: 100, z: 0 },
  contact: { x: 58, y: 95, width: 36, height: 4, z: 4 },
}

const layoutOf = (item: CanvasItem, custom?: Record<string, MagazineLayout>) => ({ ...(defaults[item.id] ?? defaults[item.kind] ?? defaults.text), ...(custom?.[item.id] ?? item.layout ?? {}) })

export default function MediaKitCanvas({ deck, editable = false, previewMode = 'desktop', onChange, onAddImage }: Props) {
  const [selected, setSelected] = useState<string | null>(null)
  const [guides, setGuides] = useState<{ x?: number; y?: number }>({})
  const dragRef = useRef<DragState | null>(null)
  const canvasRef = useRef<HTMLElement>(null)
  const packages = Array.isArray(deck.packages) ? deck.packages : deck.packages.split('\n').filter(Boolean)
  const images = deck.canvasImages ?? []
  const textValue = (id: string, fallback: string) => deck.canvasTextValues?.[id] ?? fallback
  const items: CanvasItem[] = [
    ...(deck.canvasBackgroundUrl ? [{ id: 'canvas-background', kind: 'image' as const, image: { id: 'canvas-background', url: deck.canvasBackgroundUrl, alt: 'Media kit background', radius: 'sharp' as const }, layout: { ...defaults.background } }] : []),
    { id: 'niche', kind: 'text', field: 'niche', value: deck.niche, layout: defaults.niche },
    { id: 'name', kind: 'text', field: 'name', value: deck.name, layout: defaults.name },
    { id: 'tagline', kind: 'text', value: textValue('tagline', 'Thoughtful stories. Real connection.'), layout: defaults.tagline },
    ...(deck.photoUrl !== '' ? [{ id: 'photo', kind: 'image' as const, image: { id: 'photo', url: deck.photoUrl || '/images/creator-editorial.png', alt: `Portrait of ${deck.name}`, radius: deck.photoFrame === 'circle' || deck.photoFrame === 'oval' ? 'circle' as const : deck.photoFrame === 'sharp' ? 'sharp' as const : deck.photoFrame === 'rounded' ? 'rounded' as const : 'sharp' as const }, layout: defaults.photo }] : []),
    { id: 'bioHeading', kind: 'text', value: textValue('bioHeading', 'A LITTLE ABOUT ME'), layout: defaults.bioHeading },
    { id: 'bio', kind: 'text', field: 'bio', value: deck.bio, layout: defaults.bio },
    { id: 'statsHeading', kind: 'text', value: textValue('statsHeading', 'AUDIENCE AT A GLANCE'), layout: defaults.statsHeading },
    ...[
      { id: 'followers', value: deck.followers, labelId: 'label-followers', label: 'COMMUNITY' },
      { id: 'views', value: deck.views, labelId: 'label-views', label: 'AVERAGE VIEWS' },
      { id: 'engagement', value: deck.engagement, labelId: 'label-engagement', label: 'ENGAGEMENT' },
      { id: 'location', value: deck.location, labelId: 'label-location', label: 'TOP AUDIENCE' },
    ].map((item, index) => ({ ...item, kind: 'stat' as const, field: item.id as keyof CanvasDeck, layout: { ...defaults.stats, x: 6 + index * 22.1, width: 20.2 } })),
    { id: 'packagesHeading', kind: 'text', value: textValue('packagesHeading', 'WAYS WE COULD WORK TOGETHER'), layout: defaults.packagesHeading },
    ...(deck.pillars?.length ? [{ id: 'pillarsHeading', kind: 'text' as const, value: textValue('pillarsHeading', 'SIGNATURE CONTENT PILLARS'), layout: { x: 54, y: 69, width: 40, height: 5, z: 4 } }, ...deck.pillars.map((pillar, index) => ({ id: `pillar-${index}`, kind: 'text' as const, value: pillar, layout: { x: 54, y: 75 + index * 5, width: 40, height: 4, z: 4 } }))] : []),
    ...(deck.featuredContent?.length ? [{ id: 'featuredHeading', kind: 'text' as const, value: textValue('featuredHeading', 'THE WORK · FEATURED CONTENT'), layout: defaults.featuredHeading }] : []),
    ...(deck.brands?.length ? [{ id: 'brandHeading', kind: 'text' as const, value: textValue('brandHeading', 'PAST PARTNERSHIPS'), layout: defaults.brandHeading }] : []),
    ...packages.map((value, index) => ({ id: `package-${index}`, kind: 'package' as const, value, packageIndex: index, layout: { ...defaults.package, y: 75 + index * Math.min(5.1, 12 / Math.max(packages.length, 1)) } })),
    ...(deck.featuredContent ?? []).flatMap((feature, index) => [
      ...(feature.coverUrl ? [{ id: `featured-image-${index}`, kind: 'image' as const, image: { id: `featured-image-${index}`, url: feature.coverUrl, alt: feature.title || 'Featured content image', radius: 'rounded' as const }, layout: { x: 6 + index * 30, y: 87, width: 25, height: 7, z: 5 } }] : []),
      ...(feature.title ? [{ id: `featured-${index}`, kind: 'featured' as const, value: feature.title, featuredIndex: index, featuredKey: 'title' as const, layout: { x: 6 + index * 30, y: 94, width: 25, height: 4, z: 6 } }] : []),
      ...(feature.platform ? [{ id: `featured-platform-${index}`, kind: 'featured' as const, value: feature.platform, featuredIndex: index, featuredKey: 'platform' as const, layout: { x: 6 + index * 30, y: 98, width: 16, height: 3, z: 6 } }] : []),
      ...(feature.views ? [{ id: `featured-views-${index}`, kind: 'featured' as const, value: feature.views, featuredIndex: index, featuredKey: 'views' as const, layout: { x: 23 + index * 30, y: 98, width: 8, height: 3, z: 6 } }] : []),
    ]),
    ...(deck.brands ?? []).map((brand, index) => ({ id: `brand-${index}`, kind: 'text' as const, value: brand, layout: { ...defaults.brand, x: 6 + (index % 4) * 23, y: 94 + Math.floor(index / 4) * 4, width: 21, height: 4, z: 4 } })),
    ...images.map((image, index) => ({ id: image.id, kind: 'image' as const, image, layout: deck.canvasLayout?.[image.id] ?? { x: 62 + (index % 4) * 4, y: 34 + (index % 4) * 4, width: 23, height: 19, z: 6 + index } })),
    { id: 'footer', kind: 'text', value: textValue('footer', `PARTNER WITH ${deck.name.split(' ')[0].toUpperCase()}`), layout: defaults.contact },
    ...(deck.canvasTextItems ?? []).map((item, index) => ({ id: item.id, kind: 'text' as const, value: item.text, layout: deck.canvasLayout?.[item.id] ?? { x: 8 + (index % 2) * 42, y: 28 + Math.floor(index / 2) * 8, width: 38, height: 6, z: 8 + index } })),
  ]
  const itemLayout = (item: CanvasItem) => {
    const layout = layoutOf(item, deck.canvasLayout)
    if (item.id !== 'photo') return layout
    const scale = photoSizeScale[deck.photoSize ?? 'standard']
    const width = deck.photoFrame === 'banner' ? 100 : Math.min(48, 31 * scale)
    const height = deck.photoFrame === 'banner' ? 25 : Math.min(60, 26 * scale)
    if (deck.canvasLayout?.photo) return { ...layout, width, height, ...(deck.photoFrame === 'banner' ? { x: layout.x, y: layout.y } : {}) }
    if (deck.photoFrame === 'banner') return { ...layout, x: 0, y: 0, width, height }
    return { ...layout, x: Math.max(0, Math.min(100 - width, layout.x + (layout.width - width) / 2)), y: Math.max(0, Math.min(100 - height, layout.y + (layout.height - height) / 2)), width, height }
  }
  const update = (patch: CanvasPatch) => onChange?.(patch)
  const setLayout = (id: string, layout: MagazineLayout) => update({ canvasLayout: { ...deck.canvasLayout, [id]: layout } })
  const setText = (item: CanvasItem, value: string) => {
    if (deck.canvasTextItems?.some(text => text.id === item.id)) update({ canvasTextItems: deck.canvasTextItems.map(text => text.id === item.id ? { ...text, text: value } : text) })
    else if (item.field === 'niche') update({ niche: value })
    else if (item.field === 'name') update({ name: value })
    else if (item.field === 'bio') update({ bio: value })
    else if (item.id.startsWith('pillar-')) {
      const pillars = [...(deck.pillars ?? [])]
      pillars[Number(item.id.slice(7))] = value
      update({ pillars })
    } else if (item.field === 'followers' || item.field === 'views' || item.field === 'engagement' || item.field === 'location') {
      const field = item.field
      update({ [field]: value } as CanvasPatch)
    } else if (item.packageIndex !== undefined) {
      const next = [...packages]
      next[item.packageIndex] = value
      update({ packages: next.join('\n') })
    } else if (item.featuredIndex !== undefined) {
      const featuredContent = [...(deck.featuredContent ?? [])]
      featuredContent[item.featuredIndex] = { ...featuredContent[item.featuredIndex], [item.featuredKey ?? 'title']: value }
      update({ featuredContent })
    } else if (item.id.startsWith('brand-')) {
      const brands = [...(deck.brands ?? [])]
      const index = Number(item.id.slice(6))
      brands[index] = value
      update({ brands })
    } else update({ canvasTextValues: { ...deck.canvasTextValues, [item.id]: value } })
  }
  const updateImage = (item: CanvasItem, patch: Partial<MediaKitCanvasImage>) => {
    if (item.id === 'photo') {
      if (patch.radius) update({ photoFrame: patch.radius === 'circle' ? 'circle' : patch.radius === 'sharp' ? 'sharp' : 'rounded' })
      return
    }
    if (item.id === 'canvas-background') return
    const canvasImages = images.map(image => image.id === item.id ? { ...image, ...patch } : image)
    if (item.id.startsWith('featured-image-')) {
      const featuredContent = [...(deck.featuredContent ?? [])]
      const index = Number(item.id.slice('featured-image-'.length))
      featuredContent[index] = { ...featuredContent[index], coverUrl: patch.url ?? featuredContent[index].coverUrl }
      update({ featuredContent })
    } else update({ canvasImages })
  }
  const removeItem = (item: CanvasItem) => {
    if (item.id === 'photo') update({ photoUrl: '' })
    else if (item.id === 'canvas-background') update({ canvasBackgroundUrl: '' })
    else if (item.id.startsWith('featured-image-')) {
      const featuredContent = [...(deck.featuredContent ?? [])]
      const index = Number(item.id.slice('featured-image-'.length))
      featuredContent[index] = { ...featuredContent[index], coverUrl: '' }
      update({ featuredContent })
    } else if (images.some(image => image.id === item.id)) update({ canvasImages: images.filter(image => image.id !== item.id), canvasLayout: Object.fromEntries(Object.entries(deck.canvasLayout ?? {}).filter(([id]) => id !== item.id)) })
    else if (item.packageIndex !== undefined) update({ packages: packages.filter((_, index) => index !== item.packageIndex).join('\n') })
    else if (item.id.startsWith('brand-')) update({ brands: (deck.brands ?? []).filter((_, index) => index !== Number(item.id.slice(6))) })
    else if (item.id.startsWith('featured-')) {
      const featuredContent = (deck.featuredContent ?? []).filter((_, index) => index !== item.featuredIndex)
      update({ featuredContent })
    } else if (deck.canvasTextItems?.some(text => text.id === item.id)) update({ canvasTextItems: deck.canvasTextItems.filter(text => text.id !== item.id), canvasLayout: Object.fromEntries(Object.entries(deck.canvasLayout ?? {}).filter(([id]) => id !== item.id)) })
    else if (item.id === 'niche' || item.id === 'name' || item.id === 'bio') setText(item, '')
    else update({ canvasTextValues: { ...deck.canvasTextValues, [item.id]: '' } })
    setSelected(null)
  }
  const startPointer = (event: ReactPointerEvent<HTMLElement>, item: CanvasItem, mode: 'move' | 'resize', anchor = 'se') => {
    if (!editable) return
    event.preventDefault()
    event.stopPropagation()
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect) return
    setSelected(item.id)
    dragRef.current = { id: item.id, mode, anchor, startX: event.clientX, startY: event.clientY, rect, layout: itemLayout(item) }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const movePointer = (event: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current
    if (!editable || !drag) return
    const dx = (event.clientX - drag.startX) / drag.rect.width * 100
    const dy = (event.clientY - drag.startY) / drag.rect.height * 100
    const next = drag.mode === 'move' ? { ...drag.layout, x: Math.max(0, Math.min(100 - drag.layout.width, drag.layout.x + dx)), y: Math.max(0, Math.min(100 - drag.layout.height, drag.layout.y + dy)) } : { ...drag.layout }
    if (drag.mode === 'resize') {
      if (drag.anchor.includes('w')) { next.width = Math.max(6, Math.min(drag.layout.width - dx, drag.layout.x + drag.layout.width)); next.x = drag.layout.x + drag.layout.width - next.width }
      if (drag.anchor.includes('e')) next.width = Math.max(6, Math.min(100 - drag.layout.x, drag.layout.width + dx))
      if (drag.anchor.includes('n')) { next.height = Math.max(2, Math.min(drag.layout.height - dy, drag.layout.y + drag.layout.height)); next.y = drag.layout.y + drag.layout.height - next.height }
      if (drag.anchor.includes('s')) next.height = Math.max(2, Math.min(100 - drag.layout.y, drag.layout.height + dy))
    }
    const centerX = next.x + next.width / 2
    const centerY = next.y + next.height / 2
    const xGuide = Math.abs(centerX - 50) < 1.5 ? 50 : Math.abs(next.x - 5) < 1.5 ? 5 : Math.abs(next.x + next.width - 95) < 1.5 ? 95 : undefined
    const yGuide = Math.abs(centerY - 50) < 1.5 ? 50 : Math.abs(next.y - 5) < 1.5 ? 5 : Math.abs(next.y + next.height - 95) < 1.5 ? 95 : undefined
    if (xGuide !== undefined) next.x = xGuide === 50 ? 50 - next.width / 2 : xGuide === 95 ? 95 - next.width : 5
    if (yGuide !== undefined) next.y = yGuide === 50 ? 50 - next.height / 2 : yGuide === 95 ? 95 - next.height : 5
    setGuides({ x: xGuide, y: yGuide })
    setLayout(drag.id, next)
  }
  const stopPointer = () => { dragRef.current = null; setGuides({}) }
  const changeLayer = (item: CanvasItem, amount: number) => setLayout(item.id, { ...itemLayout(item), z: Math.max(1, itemLayout(item).z + amount) })
  const duplicateItem = (item: CanvasItem) => {
    const layout = itemLayout(item)
    const id = crypto.randomUUID()
    if (item.kind === 'image' && item.image) {
      const copy = { ...item.image, id }
      if (item.id === 'photo' || item.id.startsWith('featured-image-')) update({ canvasImages: [...images, copy] })
      else update({ canvasImages: [...images, copy] })
      update({ canvasLayout: { ...deck.canvasLayout, [id]: { ...layout, x: Math.min(100 - layout.width, layout.x + 4), y: Math.min(100 - layout.height, layout.y + 4), z: layout.z + 1 } } })
    }     else if (item.kind === 'package' && item.value) update({ packages: [...packages, item.value].join('\n') })
    else update({ canvasTextItems: [...(deck.canvasTextItems ?? []), { id, text: item.value ?? '' }], canvasLayout: { ...deck.canvasLayout, [id]: { ...layout, x: Math.min(100 - layout.width, layout.x + 4), y: Math.min(100 - layout.height, layout.y + 4), z: layout.z + 1 } } })

  }
  const reset = () => update({ canvasLayout: undefined })
  const displayText = (item: CanvasItem, fallback: string) => item.field ? item.value ?? '' : deck.canvasTextItems?.find(text => text.id === item.id)?.text ?? textValue(item.id, item.value ?? fallback)
  const renderTextInput = (item: CanvasItem, fallback: string, className = '') => editable
    ? <textarea className={`magazine-canvas-text ${className}`} aria-label={fallback || item.id} value={displayText(item, fallback)} onChange={event => setText(item, event.target.value)} onPointerDown={event => event.stopPropagation()} />
    : <span className={className}>{displayText(item, fallback)}</span>
  const currency = deck.currency ?? 'USD'
  const styleFor = (item: CanvasItem): CSSProperties => { const layout = itemLayout(item); return { left: `${layout.x}%`, top: `${layout.y}%`, width: `${layout.width}%`, height: `${layout.height}%`, zIndex: layout.z } }
  const orderedItems = [...items].sort((a, b) => itemLayout(a).z - itemLayout(b).z)

  return <article ref={canvasRef} className={`media-kit-canvas magazine-canvas-page ${previewMode === 'mobile' ? 'media-kit-canvas-mobile' : ''}`} aria-label="Interactive media kit canvas" onPointerMove={movePointer} onPointerUp={stopPointer} onPointerCancel={stopPointer} onPointerDown={event => { if (!(event.target as HTMLElement).closest('.magazine-canvas-item, .magazine-canvas-toolbar')) setSelected(null) }} onKeyDown={event => { if (event.key === 'Escape') setSelected(null) }}>
    {editable && <div className="magazine-canvas-toolbar media-kit-canvas-toolbar"><span>MEDIA KIT CANVAS</span><button type="button" onClick={() => onAddImage?.()}><ImagePlus/> Add Image</button><button type="button" onClick={() => onAddImage?.(undefined, true)}>Set Background</button><button type="button" onClick={reset}><RotateCcw/> Reset Layout</button></div>}
    {guides.x !== undefined && <span className="magazine-canvas-guide magazine-canvas-guide-x" style={{ left: `${guides.x}%` }} aria-hidden="true"/>}
    {guides.y !== undefined && <span className="magazine-canvas-guide magazine-canvas-guide-y" style={{ top: `${guides.y}%` }} aria-hidden="true"/>}
    {orderedItems.map(item => {
      const active = editable && selected === item.id
      const layout = itemLayout(item)
      const packageAmount = item.value?.match(/\$\s*([\d,.]+)/)?.[1]
      const packageName = item.value?.replace(/\s*[—-]\s*\$\s*[\d,.]+/, '') ?? ''
      const sourceImage = item.image
      const isBackground = item.id === 'canvas-background'
      return <section key={item.id} className={`magazine-canvas-item media-kit-canvas-item media-kit-item-${item.kind} ${active ? 'is-selected' : ''} ${isBackground ? 'is-background' : ''}`} style={styleFor(item)} onClick={() => editable && setSelected(item.id)} onPointerDown={event => { if (!(event.target as HTMLElement).closest('textarea,button,a,input,select')) startPointer(event, item, 'move') }}>
        {editable && <button type="button" className="magazine-canvas-drag" aria-label={`Move ${item.id}`} onPointerDown={event => startPointer(event, item, 'move')}>Move</button>}
        {active && <div className={`magazine-canvas-actions ${layout.y < 12 ? 'toolbar-below' : 'toolbar-above'}`} onPointerDown={event => event.stopPropagation()}><button type="button" aria-label="Bring forward" title="Bring forward" onMouseDown={event => event.preventDefault()} onClick={() => changeLayer(item, 1)}><ArrowUp/></button><button type="button" aria-label="Send backward" title="Send backward" onMouseDown={event => event.preventDefault()} onClick={() => changeLayer(item, -1)}><ArrowDown/></button><button type="button" aria-label="Duplicate item" title="Duplicate" onMouseDown={event => event.preventDefault()} onClick={() => duplicateItem(item)}><Copy/></button>{sourceImage && <><button type="button" onMouseDown={event => event.preventDefault()} onClick={() => item.id === 'canvas-background' ? onAddImage?.(undefined, true) : onAddImage?.(item.id)}>Replace</button>{item.id !== 'photo' && item.id !== 'canvas-background' && <button type="button" onMouseDown={event => event.preventDefault()} onClick={() => { update({ canvasBackgroundUrl: sourceImage.url, canvasImages: images.filter(image => image.id !== item.id) }); setSelected('canvas-background') }}>Set background</button>}<select aria-label="Image corner radius" value={sourceImage.radius ?? 'sharp'} onChange={event => updateImage(item, { radius: event.target.value as MediaKitCanvasImage['radius'] })}><option value="sharp">Sharp</option><option value="rounded">Rounded</option><option value="circle">Circle</option></select></>}<button type="button" aria-label="Delete item" title="Delete" onMouseDown={event => event.preventDefault()} onClick={() => removeItem(item)}><Trash2/></button></div>}
        {item.kind === 'image' && sourceImage && <div className={`magazine-canvas-image-frame radius-${sourceImage.radius ?? 'sharp'} ${item.id === 'photo' ? `photo-fit-${deck.photoFit ?? 'face'} photo-frame-${deck.photoFrame ?? 'rounded'}` : ''}`}>{sourceImage.url && <Image src={sourceImage.url} alt={sourceImage.alt || 'Media kit image'} fill unoptimized sizes="(max-width: 680px) 45vw, 280px"/>}</div>}
        {item.kind === 'text' && item.id === 'name' && <>{renderTextInput(item, 'Creator name', 'media-kit-name')}<span className="media-kit-name-rule"/></>}
        {item.kind === 'text' && item.id === 'niche' && renderTextInput(item, 'Niche tags', 'media-kit-niche')}
        {item.kind === 'text' && item.id === 'tagline' && renderTextInput(item, 'Short tagline', 'media-kit-tagline')}
        {item.kind === 'text' && ['bioHeading','statsHeading','packagesHeading','pillarsHeading','featuredHeading','brandHeading'].includes(item.id) && renderTextInput(item, item.id === 'bioHeading' ? 'Bio section title' : item.id === 'statsHeading' ? 'Stats section title' : 'Packages section title', 'media-kit-section-title')}
        {item.kind === 'text' && item.id === 'bio' && renderTextInput(item, 'Bio paragraph', 'media-kit-bio')}
        {item.kind === 'text' && item.id.startsWith('brand-') && renderTextInput(item, 'Brand name', 'media-kit-brand')}
        {item.kind === 'text' && item.id.startsWith('pillar-') && renderTextInput(item, 'Content pillar', 'media-kit-brand')}
        {item.kind === 'text' && deck.canvasTextItems?.some(text => text.id === item.id) && renderTextInput(item, 'Text block', 'media-kit-featured-label')}
        {item.kind === 'text' && item.id === 'footer' && renderTextInput(item, 'Contact call to action', 'media-kit-footer')}
        {item.kind === 'stat' && <div className="media-kit-stat-card">{editable ? <><input className="media-kit-stat-value" aria-label={`${item.label} metric`} value={item.value ?? ''} onChange={event => setText(item, event.target.value)} onPointerDown={event => event.stopPropagation()}/><input className="media-kit-stat-label" aria-label={`${item.label} label`} value={textValue(item.labelId!, item.label!)} onChange={event => update({ canvasTextValues: { ...deck.canvasTextValues, [item.labelId!]: event.target.value } })} onPointerDown={event => event.stopPropagation()}/></> : <><strong>{item.value}</strong><span>{textValue(item.labelId!, item.label!)}</span></>}</div>}
        {item.kind === 'package' && <div className="media-kit-package-card">{editable ? <textarea className="magazine-canvas-text media-kit-package-name" aria-label={`Package ${Number(item.packageIndex) + 1}`} value={item.value ?? ''} onChange={event => setText(item, event.target.value)} onPointerDown={event => event.stopPropagation()}/> : <><span>{packageName}</span><strong>{packageAmount ? formatDeckPrice(Number(packageAmount.replace(/,/g, '')), currency) : 'Let’s talk'}</strong></>}</div>}
        {item.kind === 'featured' && renderTextInput(item, item.featuredKey === 'platform' ? 'Featured platform' : item.featuredKey === 'views' ? 'Featured views' : 'Featured work title', 'media-kit-featured-label')}
        {active && ['n','ne','e','se','s','sw','w','nw'].map(anchor => <button key={anchor} type="button" aria-label={`Resize item ${anchor}`} className={`magazine-canvas-resize handle-${anchor}`} onPointerDown={event => startPointer(event, item, 'resize', anchor)} onPointerMove={movePointer} onPointerUp={stopPointer}/>) }
      </section>
    })}
  </article>
}
