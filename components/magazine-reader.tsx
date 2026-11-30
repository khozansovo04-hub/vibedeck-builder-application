'use client'

import Image from 'next/image'
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type TouchEvent } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { magazineTemplateFor, type MagazinePage } from '@/lib/magazine'

function safeImageUrl(value?: string) {
  if (!value) return ''
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:' ? value : ''
  } catch {
    return ''
  }
}

function MagazinePageView({ page, index, total, isFree }: { page?: MagazinePage; index: number; total: number; isFree: boolean }) {
  if (!page) return <article className="magazine-page magazine-page-empty" aria-hidden="true"/>
  const template = magazineTemplateFor(page, index, total)
  const image = safeImageUrl(page.imageUrl)
  const lines = page.content.split('\n').map(line => line.trim()).filter(Boolean)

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
      {(template === 'back-cover' || index === total - 1) && isFree && <a className="magazine-viral-footer" href="/" target="_blank" rel="noreferrer">Published with VibeDeck — Create your interactive magazine or media kit in 60s →</a>}
    </div>
  </article>
}

export default function MagazineReader({ pages, isFree = true, previewMode }: { pages: MagazinePage[]; isFree?: boolean; previewMode?: 'desktop' | 'mobile' }) {
  const [pageIndex, setPageIndex] = useState(0)
  const [mobile, setMobile] = useState(previewMode === 'mobile')
  const [turning, setTurning] = useState<'next' | 'previous' | null>(null)
  const touchStart = useRef<number | null>(null)
  const turnTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const step = mobile ? 1 : 2
  const lastIndex = Math.max(0, pages.length - (mobile ? 1 : 2))
  const currentIndex = Math.min(pageIndex, lastIndex)

  useEffect(() => {
    if (previewMode) {
      setMobile(previewMode === 'mobile')
      return
    }
    const query = window.matchMedia('(max-width: 720px)')
    const update = () => setMobile(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [previewMode])

  useEffect(() => () => { if (turnTimer.current) clearTimeout(turnTimer.current) }, [])

  const turnPage = useCallback((direction: 'next' | 'previous') => {
    if (turning || (direction === 'next' && currentIndex >= lastIndex) || (direction === 'previous' && currentIndex <= 0)) return
    setTurning(direction)
    turnTimer.current = setTimeout(() => {
      setPageIndex(index => Math.max(0, Math.min(lastIndex, index + (direction === 'next' ? step : -step))))
      setTurning(null)
      turnTimer.current = null
    }, 430)
  }, [currentIndex, lastIndex, step, turning])

  const onTouchStart = (event: TouchEvent<HTMLDivElement>) => { touchStart.current = event.changedTouches[0]?.clientX ?? null }
  const onTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const start = touchStart.current
    const end = event.changedTouches[0]?.clientX
    if (start === null || end === undefined) return
    const distance = end - start
    if (Math.abs(distance) > 45) turnPage(distance < 0 ? 'next' : 'previous')
    touchStart.current = null
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') turnPage('next')
    if (event.key === 'ArrowLeft') turnPage('previous')
  }
  const nextOverlayIndex = turning === 'next' ? currentIndex + step : Math.max(0, currentIndex - 1)
  const currentOverlayIndex = turning === 'next' ? currentIndex + (mobile ? 0 : 1) : currentIndex

  return <section className={`magazine-reader ${mobile ? 'magazine-reader-mobile' : ''} ${previewMode === 'desktop' ? 'magazine-reader-desktop' : ''}`} aria-label="Interactive digital magazine">
    <div className="magazine-book" role="region" aria-label="Magazine pages. Use the arrow keys or navigation buttons to turn pages." tabIndex={0} onKeyDown={onKeyDown} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <div className="magazine-spread" aria-live="polite">
        {mobile ? <MagazinePageView page={pages[currentIndex]} index={currentIndex} total={pages.length} isFree={isFree}/> : <>
          <MagazinePageView page={pages[currentIndex]} index={currentIndex} total={pages.length} isFree={isFree}/>
          <MagazinePageView page={pages[currentIndex + 1]} index={currentIndex + 1} total={pages.length} isFree={isFree}/>
        </>}
      </div>
      {turning && <div className={`magazine-turn-sheet magazine-turn-${turning} ${mobile ? 'magazine-turn-mobile' : ''}`}>
        <div className="magazine-turn-face magazine-turn-front"><MagazinePageView page={pages[currentOverlayIndex]} index={currentOverlayIndex} total={pages.length} isFree={isFree}/></div>
        <div className="magazine-turn-face magazine-turn-back"><MagazinePageView page={pages[nextOverlayIndex]} index={nextOverlayIndex} total={pages.length} isFree={isFree}/></div>
      </div>}
    </div>
    <div className="magazine-reader-controls"><button type="button" aria-label="Previous page" onClick={() => turnPage('previous')} disabled={currentIndex === 0 || Boolean(turning)}><ArrowLeft size={16}/></button><span>{pages.length ? mobile ? `Page ${currentIndex + 1} of ${pages.length}` : `Page ${currentIndex + 1}–${Math.min(currentIndex + 2, pages.length)} of ${pages.length}` : 'No pages yet'}</span><button type="button" aria-label="Next page" onClick={() => turnPage('next')} disabled={currentIndex >= lastIndex || Boolean(turning)}><ArrowRight size={16}/></button></div>
  </section>
}
