'use client'

import Image from 'next/image'
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type TouchEvent } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, Columns2 } from 'lucide-react'
import { magazineTemplateFor, type MagazineBlock, type MagazinePage } from '@/lib/magazine'
import MagazineCanvasEditor from '@/components/magazine-canvas-editor'

type ViewMode = 'single' | 'spread'
function safeImageUrl(value?: string) {
  if (!value) return ''
  try { const url = new URL(value); return url.protocol === 'https:' || url.protocol === 'http:' ? value : '' } catch { return '' }
}
function safeEmbedUrl(block: Extract<MagazineBlock, { type: 'video' }>) {
  try {
    const url = new URL(block.url)
    const allowed = block.provider === 'youtube' ? url.hostname === 'www.youtube-nocookie.com' : block.provider === 'tiktok' ? url.hostname === 'www.tiktok.com' : url.hostname === 'www.instagram.com'
    return allowed && url.protocol === 'https:' ? url.href : ''
  } catch { return '' }
}
export function MagazineBlockView({ block }: { block: MagazineBlock }) {
  if (block.type === 'quote') return block.quote.trim() || block.attribution.trim() ? <blockquote className="magazine-pull-quote"><p>{block.quote.trim() ? `“${block.quote}”` : ''}</p>{block.attribution && <cite>{block.attribution}</cite>}</blockquote> : null
  if (block.type === 'video') {
    const embedUrl = safeEmbedUrl(block)
    return embedUrl ? <div className={`magazine-video magazine-video-${block.provider}`}><iframe src={embedUrl} title={`${block.provider} video`} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/></div> : null
  }
  if (block.type === 'product') return <article className="magazine-product-card">{safeImageUrl(block.imageUrl) && <div className="magazine-product-image"><Image src={block.imageUrl} alt={block.name || 'Featured product'} fill sizes="(max-width:720px) 70vw, 280px" unoptimized/></div>}<div><span>THE EDIT</span><h3>{block.name || 'Featured piece'}</h3><p>{block.price}</p>{safeImageUrl(block.buyUrl) && <a href={safeImageUrl(block.buyUrl)} target="_blank" rel="noreferrer">Buy Now <ArrowRight/></a>}</div></article>
  return <div className="magazine-logo-grid" aria-label="Brand partners">{block.brands.filter(Boolean).map((brand, index) => <span key={`${brand}-${index}`}>{brand}</span>)}</div>
}
function MagazinePageView({ page, index, total, isFree, editable, onPageChange, onAddImage, onDeleteBlock }: { page?: MagazinePage; index: number; total: number; isFree: boolean; editable?: boolean; onPageChange?: (page: MagazinePage) => void; onAddImage?: (pageId: string, imageId?: string) => void; onDeleteBlock?: (pageId: string, blockId: string) => void }) {
  if (!page) return <article className="magazine-page magazine-page-empty" aria-hidden="true"/>
  if (editable && onPageChange && onAddImage && onDeleteBlock) return <MagazineCanvasEditor page={page} index={index} total={total} onChange={onPageChange} onAddImage={imageId => onAddImage(page.id, imageId)} onDeleteBlock={blockId => onDeleteBlock(page.id, blockId)}/>
  const template = magazineTemplateFor(page, index, total)
  const image = safeImageUrl(page.imageUrl)
  const lines = page.content.split('\n').map(line => line.trim()).filter(Boolean)
  const blocks = page.blocks ?? []
  if (page.layout || page.canvasImages?.length || page.canvasTexts?.length) {
    const defaults = { title: { x: 8, y: 19, width: 68, height: 17, z: 3 }, content: { x: 8, y: 40, width: 58, height: 34, z: 2 }, background: { x: 0, y: 0, width: 100, height: 100, z: 0 }, block: { x: 54, y: 42, width: 38, height: 20, z: 4 }, image: { x: 60, y: 18, width: 30, height: 54, z: 4 }, text: { x: 20, y: 26, width: 42, height: 16, z: 5 } }
    const styleFor = (id: string, type: keyof typeof defaults, fallback?: typeof defaults[keyof typeof defaults]) => { const layout = { ...(fallback ?? defaults[type]), ...(page.layout?.[id] ?? {}) }; return { left: `${layout.x}%`, top: `${layout.y}%`, width: `${layout.width}%`, height: `${layout.height}%`, zIndex: layout.z } }
    return <article className={`magazine-page magazine-template-${template} magazine-layout-page`}>
      {image && <div className="magazine-layout-background" style={styleFor('background', 'background')}><Image src={image} alt={`${page.title || `Page ${index + 1}`} artwork`} fill sizes="100vw" unoptimized/></div>}
      {page.title && <h2 className="magazine-layout-title" style={styleFor('title', 'title')}>{page.title}</h2>}
      {page.content && <div className="magazine-layout-content" style={styleFor('content', 'content')}>{lines.map((line, lineIndex) => <p key={`${line}-${lineIndex}`}>{line}</p>)}</div>}
      {page.canvasTexts?.map(text => <div key={text.id} className="magazine-layout-text" style={styleFor(text.id, 'text')}>{text.text}</div>)}
      {blocks.map((block, blockIndex) => <div key={block.id} className="magazine-layout-block" style={styleFor(block.id, 'block', { ...defaults.block, x: blockIndex % 2 ? 54 : 10, y: 60 + Math.floor(blockIndex / 2) * 18, width: 38, height: 18, z: 4 + blockIndex })}><MagazineBlockView block={block}/></div>)}
      {page.canvasImages?.map((canvasImage, imageIndex) => <div key={canvasImage.id} className={`magazine-layout-image radius-${canvasImage.radius ?? 'sharp'}`} style={styleFor(canvasImage.id, 'image', { ...defaults.image, x: imageIndex % 2 ? 12 : 60, y: 18 + Math.floor(imageIndex / 2) * 12, z: 4 + imageIndex })}><Image src={canvasImage.url} alt={canvasImage.alt || 'Magazine image'} fill sizes="40vw" unoptimized/></div>)}
      {(template === 'back-cover' || index === total - 1) && isFree && <a className="magazine-viral-footer" href="/" target="_blank" rel="noreferrer">Published with VibeDeck — Create your interactive magazine or media kit in 60s →</a>}
      <span className="magazine-page-number">{String(index + 1).padStart(2, '0')}</span>
    </article>
  }
  return <article className={`magazine-page magazine-template-${template}`}>
    <span className="magazine-page-number">{String(index + 1).padStart(2, '0')}</span>
    {image && <div className="magazine-page-image"><Image src={image} alt={`${page.title || `Page ${index + 1}`} artwork`} fill sizes="(max-width: 720px) 88vw, 42vw" unoptimized/></div>}
    <div className="magazine-page-copy">
      {template === 'cover' && <span className="magazine-kicker">A VIBEDECK EDITION</span>}
      {template === 'editors-note' && <span className="magazine-kicker">A NOTE FROM THE EDITOR</span>}
      {template === 'lookbook' && <span className="magazine-kicker">THE LOOKBOOK</span>}
      {template === 'feature' && <span className="magazine-kicker">IN THIS ISSUE</span>}
      <h2>{page.title || `Page ${index + 1}`}</h2>
      {template === 'lookbook' ? <div className="magazine-lookbook-grid">{(lines.length ? lines : ['A considered detail', 'Made for every day', 'A favorite, revisited']).map((line, itemIndex) => <div key={`${line}-${itemIndex}`}><span>0{itemIndex + 1}</span><p>{line}</p></div>)}</div> : lines.map((line, lineIndex) => <p key={`${line}-${lineIndex}`}>{line}</p>)}
      {page.blocks?.map(block => <MagazineBlockView key={block.id} block={block}/>)}
      {(template === 'back-cover' || index === total - 1) && isFree && <a className="magazine-viral-footer" href="/" target="_blank" rel="noreferrer">Published with VibeDeck — Create your interactive magazine or media kit in 60s →</a>}
    </div>
  </article>
}

export default function MagazineReader({ pages, isFree = true, previewMode, editable = false, onPageChange, onAddImage, onDeleteBlock }: { pages: MagazinePage[]; isFree?: boolean; previewMode?: 'desktop' | 'mobile'; editable?: boolean; onPageChange?: (page: MagazinePage) => void; onAddImage?: (pageId: string, imageId?: string) => void; onDeleteBlock?: (pageId: string, blockId: string) => void }) {
  const [pageIndex, setPageIndex] = useState(0)
  const [mobile, setMobile] = useState(previewMode === 'mobile')
  const [viewMode, setViewMode] = useState<ViewMode>('single')
  const [turning, setTurning] = useState<'next' | 'previous' | null>(null)
  const touchStart = useRef<number | null>(null)
  const turnTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const spread = viewMode === 'spread' && !mobile
  const lastIndex = Math.max(0, spread ? pages.length < 2 ? 0 : pages.length % 2 === 0 ? pages.length - 1 : pages.length - 2 : pages.length - 1)
  const currentIndex = Math.min(pageIndex, lastIndex)
  const turnStep = (direction: 'next' | 'previous') => spread ? (direction === 'next' ? currentIndex === 0 ? 1 : 2 : currentIndex === 1 ? 1 : 2) : 1

  useEffect(() => {
    if (previewMode) { setMobile(previewMode === 'mobile'); return }
    const query = window.matchMedia('(max-width: 720px)')
    const update = () => setMobile(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [previewMode])
  useEffect(() => { if (mobile) setViewMode('single') }, [mobile])
  useEffect(() => () => { if (turnTimer.current) clearTimeout(turnTimer.current) }, [])

  const turnPage = useCallback((direction: 'next' | 'previous') => {
    const step = spread ? (direction === 'next' ? currentIndex === 0 ? 1 : 2 : currentIndex === 1 ? 1 : 2) : 1
    if (turning || (direction === 'next' && currentIndex >= lastIndex) || (direction === 'previous' && currentIndex <= 0)) return
    setTurning(direction)
    turnTimer.current = setTimeout(() => {
      setPageIndex(index => Math.max(0, Math.min(lastIndex, index + (direction === 'next' ? step : -step))))
      setTurning(null)
      turnTimer.current = null
    }, 430)
  }, [currentIndex, lastIndex, spread, turning])
  const onTouchStart = (event: TouchEvent<HTMLDivElement>) => { touchStart.current = event.changedTouches[0]?.clientX ?? null }
  const onTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const start = touchStart.current
    const end = event.changedTouches[0]?.clientX
    if (start === null || end === undefined) return
    if (Math.abs(end - start) > 45) turnPage(end < start ? 'next' : 'previous')
    touchStart.current = null
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') turnPage('next')
    if (event.key === 'ArrowLeft') turnPage('previous')
  }
  const nextOverlayIndex = turning === 'next' ? Math.min(pages.length - 1, currentIndex + turnStep('next')) : Math.max(0, currentIndex - turnStep('previous'))
  const currentOverlayIndex = turning === 'next' ? currentIndex + (spread && currentIndex > 0 ? 1 : 0) : currentIndex
  const visiblePageCount = spread && currentIndex > 0 && currentIndex + 1 < pages.length ? 2 : 1

  return <section className={`magazine-reader ${mobile ? 'magazine-reader-mobile' : ''} ${previewMode === 'desktop' ? 'magazine-reader-desktop' : ''} ${spread ? 'magazine-reader-spread' : 'magazine-reader-single'}`} aria-label="Interactive digital magazine">
    <div className="magazine-book" role="region" aria-label="Magazine pages. Use the arrow keys or navigation buttons to turn pages." tabIndex={0} onKeyDown={onKeyDown} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <div className="magazine-spread" aria-live="polite">
        {Array.from({ length: visiblePageCount }, (_, offset) => <MagazinePageView key={pages[currentIndex + offset]?.id ?? offset} page={pages[currentIndex + offset]} index={currentIndex + offset} total={pages.length} isFree={isFree} editable={editable} onPageChange={onPageChange} onAddImage={onAddImage} onDeleteBlock={onDeleteBlock}/>)}
      </div>
      {turning && <div className={`magazine-turn-sheet magazine-turn-${turning} ${mobile ? 'magazine-turn-mobile' : ''}`}><div className="magazine-turn-face magazine-turn-front"><MagazinePageView page={pages[currentOverlayIndex]} index={currentOverlayIndex} total={pages.length} isFree={isFree}/></div><div className="magazine-turn-face magazine-turn-back"><MagazinePageView page={pages[nextOverlayIndex]} index={nextOverlayIndex} total={pages.length} isFree={isFree}/></div></div>}
    </div>
    <div className="magazine-reader-controls">
      <button type="button" aria-label="Previous page" onClick={() => turnPage('previous')} disabled={currentIndex === 0 || Boolean(turning)}><ArrowLeft/></button>
      <span>{pages.length ? spread ? `Page ${currentIndex + 1}${visiblePageCount === 2 ? `–${Math.min(currentIndex + 2, pages.length)}` : ''} of ${pages.length}` : `Page ${currentIndex + 1} of ${pages.length}` : 'No pages yet'}</span>
      <button type="button" aria-label="Next page" onClick={() => turnPage('next')} disabled={currentIndex >= lastIndex || Boolean(turning)}><ArrowRight/></button>
      {!mobile && <div className="magazine-view-switch" role="group" aria-label="Magazine page layout"><button type="button" aria-pressed={viewMode === 'single'} className={viewMode === 'single' ? 'active' : ''} onClick={() => { setViewMode('single'); setPageIndex(0) }}><BookOpen/>Single Page</button><button type="button" aria-pressed={viewMode === 'spread'} className={viewMode === 'spread' ? 'active' : ''} onClick={() => { setViewMode('spread'); setPageIndex(0) }}><Columns2/>2-Page Spread</button></div>}
    </div>
  </section>
}
