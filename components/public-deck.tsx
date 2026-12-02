'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ArrowRight, Check, X } from 'lucide-react'
import ExportEventKit from '@/components/export-event-kit'
import CurrencySwitcher from '@/components/currency-switcher'
import MagazineReader, { MagazineBlockView } from '@/components/magazine-reader'
import type { DeckFormat, MagazinePage } from '@/lib/magazine'
import { formatDeckPrice, type DeckCurrency } from '@/lib/currency'
import type { FeaturedContentItem } from '@/components/deck-showcase-editor'
import MediaKitCanvas from '@/components/media-kit-canvas'

type Deck = { name: string; niche: string; bio: string; followers: string; views: string; engagement: string; location: string; packages: string[] | string; email: string; whatsapp: string; theme: string; currency?: DeckCurrency; brands?: string[]; featuredContent?: FeaturedContentItem[]; typography?: string; boldHeadings?: boolean; textColor?: string; autoContrast?: boolean; pillars?: string[]; pitch?: string; photoFrame?: 'arch' | 'circle' | 'rounded' | 'sharp' | 'pill' | 'banner' | 'oval' | 'diamond' | 'hexagon' | 'angled' | 'polaroid' | 'wave'; photoSize?: 'mini' | 'compact' | 'medium' | 'standard' | 'large' | 'hero' | 'monumental' | 'full'; photoFit?: 'face' | 'center' | 'contain'; photoUrl?: string; format?: DeckFormat; pages?: MagazinePage[]; canvasLayout?: Record<string, import('@/lib/magazine').MagazineLayout>; canvasImages?: import('@/lib/magazine').MediaKitCanvasImage[]; canvasTextValues?: Record<string, string>; canvasTextItems?: { id: string; text: string }[]; canvasBackgroundUrl?: string }
export default function PublicDeck({ deck, deckId, demo = false, ownerPlan = 'free' }: { deck: Deck; deckId?: string; demo?: boolean; ownerPlan?: string }) {
  const [modal, setModal] = useState(false)
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [brand, setBrand] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [selectedPackage, setSelectedPackage] = useState('')
  const [campaignTimeline, setCampaignTimeline] = useState('Flexible')
  const [currency, setCurrency] = useState<DeckCurrency>(deck.currency ?? 'USD')
  const [activeExtraPage, setActiveExtraPage] = useState(0)
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('print') === '1') window.setTimeout(() => window.print(), 600)
    if (!deckId || demo) return
    void fetch(`/api/decks/${encodeURIComponent(deckId)}/views`, { method: 'POST', keepalive: true })
  }, [deckId, demo])
  const sendInquiry = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy(true); setError('')
    if (demo || !deckId) { setSent(true); setBusy(false); return }
    try {
      const response = await fetch(`/api/decks/${encodeURIComponent(deckId)}/inquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ brandName: brand, email, message, packageName: selectedPackage || packages[0] || '', campaignTimeline }),
      })
      const result = await response.json().catch(() => ({})) as { error?: string }
      if (!response.ok) setError(result.error || 'We could not send your note just now. Please try again.')
      else setSent(true)
    } catch {
      setError('We could not send your note just now. Please try again.')
    } finally {
      setBusy(false)
    }
  }
  const packages = Array.isArray(deck.packages) ? deck.packages : deck.packages.split('\n').filter(Boolean)
  const inkStyle = deck.autoContrast === false && deck.textColor ? { '--deck-ink': deck.textColor } as React.CSSProperties : undefined
  const deckUrl = typeof window === 'undefined' ? '/deck/sofia-laurent' : `${window.location.origin}${window.location.pathname}`
  const packageLabel = (item: string) => {
    const amount = item.match(/\$\s*([\d,.]+)/)?.[1]
    const label = item.replace(/\s*[—-]\s*\$\s*[\d,.]+/, '')
    return amount ? `${label} — ${formatDeckPrice(Number(amount.replace(/,/g, '')), currency)}` : item
  }
  return <main className={`deck-public ${deck.theme} font-${deck.typography||'vogue'} ${deck.boldHeadings?'bold-headings':''} ${deck.format==='magazine'?'':'public-canvas-enabled'}`} style={inkStyle}><header className="public-deck-nav"><Link href="/" className="wordmark"><span className="brand-symbol">v.</span> vibedeck</Link><span>{deck.format==='magazine'?'DIGITAL MAGAZINE / BOOKLET':'CREATOR MEDIA KIT'}</span></header><div className="public-deck-content">{deck.format==='magazine'?<MagazineReader pages={deck.pages??[]} isFree={ownerPlan!=='pro'&&ownerPlan!=='agency'}/>:<><MediaKitCanvas deck={deck}/><section className={`public-cover ${deck.theme} frame-${deck.photoFrame||'arch'} size-${deck.photoSize||'standard'}`}>{deck.photoFrame==='banner'&&<div className={`public-cover-banner photo-fit-${deck.photoFit||'face'}`}><Image src={deck.photoUrl||"/images/creator-editorial.png"} alt={`Portrait of ${deck.name}`} fill sizes="(max-width:680px) 100vw, 900px" unoptimized={Boolean(deck.photoUrl)}/></div>}<div className="public-cover-copy"><span>{deck.niche.toUpperCase()}</span><h1>{deck.name}</h1><p>Thoughtful stories.<br/>Real connection.</p></div><div className={`public-cover-image frame-${deck.photoFrame||'arch'} photo-size-${deck.photoSize||'standard'} photo-fit-${deck.photoFit||'face'}`}><Image src={deck.photoUrl||"/images/creator-editorial.png"} alt={`Portrait for ${deck.name}'s creator media kit`} fill priority sizes="(max-width:680px) 65vw, 360px" unoptimized={Boolean(deck.photoUrl)}/></div></section>{deck.pages?.length ? <section className="public-extra-pages" aria-label="Additional media kit pages"><div className="public-page-tabs" role="tablist" aria-label="Media kit pages">{deck.pages.map((page,index)=><button key={page.id} type="button" role="tab" id={`public-page-tab-${page.id}`} aria-controls={`public-page-panel-${page.id}`} aria-selected={activeExtraPage===index} onClick={()=>setActiveExtraPage(index)}>{page.title || `Page ${index+2}`}</button>)}</div>{deck.pages.map((page,index)=>index===activeExtraPage?<article key={page.id} role="tabpanel" id={`public-page-panel-${page.id}`} aria-labelledby={`public-page-tab-${page.id}`}><h2>{page.title || `Page ${index+2}`}</h2>{page.imageUrl && <Image src={page.imageUrl} alt={`${page.title || `Page ${index+2}`} artwork`} width={960} height={600} unoptimized/>}<p>{page.content || 'This page is ready for your story.'}</p>{page.blocks?.map(block => <MagazineBlockView key={block.id} block={block}/>)}</article>:null)}</section>:null}<section className="public-bio"><h2>A little about me</h2><p>{deck.bio}</p></section>{deck.pillars?.length?<section className="public-pillars" aria-labelledby="public-pillars-title"><h2 id="public-pillars-title">Signature content pillars</h2><div className="deck-pillar-list">{deck.pillars.map((pillar,index)=><span key={`${pillar}-${index}`}>{pillar}</span>)}</div></section>:null}<section className="public-stats"><div><strong>{deck.followers}</strong><span>COMMUNITY</span></div><div><strong>{deck.views}</strong><span>AVERAGE VIEWS</span></div><div><strong>{deck.engagement}</strong><span>ENGAGEMENT</span></div><div><strong style={{fontSize:17}}>{deck.location.split(' · ')[0]}</strong><span>TOP AUDIENCE</span></div></section><section className="public-packages"><div className="public-packages-heading"><h2>Ways we could work together</h2><div><span>VIEW RATES IN</span><CurrencySwitcher value={currency} onChange={setCurrency}/></div></div>{packages.map((item,index)=>{const amount=item.match(/\$\s*([\d,.]+)/)?.[1];const formatted=amount?formatDeckPrice(Number(amount.replace(/,/g,'')),currency):'Let’s talk';const label=item.replace(/\s*[—-]\s*\$\s*[\d,.]+/,'');return <div className="public-package" key={`${item}-${index}`}><span>{label}</span><strong>{formatted}</strong></div>})}</section>{deck.featuredContent?.some((item)=>item.title||item.coverUrl)?<section className="public-featured"><div className="public-featured-heading"><span>THE WORK</span><h2>Featured content</h2></div><div className="public-featured-grid">{deck.featuredContent.filter((item)=>item.title||item.coverUrl).map((item,index)=><a className="public-featured-card" href={item.url||undefined} key={`${item.title}-${index}`} target={item.url?'_blank':undefined} rel={item.url?'noreferrer noopener':undefined}><div className="public-featured-cover">{item.coverUrl?<Image src={item.coverUrl} alt={`${item.title||'Featured content'} cover`} fill sizes="(max-width:680px) 88vw, 280px" unoptimized/>:<span>FEATURED</span>}</div><div className="public-featured-meta"><span>{item.platform||'Featured content'}</span>{item.views&&<strong>{item.views}</strong>}</div><h3>{item.title||'Featured content'}</h3></a>)}</div></section>:null}{deck.brands?.length ? <section className="public-brands"><span>PAST PARTNERSHIPS</span>{deck.brands.map((brand) => <b key={brand}>{brand}</b>)}</section> : null}</>}<div className="public-cta"><button onClick={()=>{setModal(true);setSent(false)}}>Work With Me <ArrowRight size={14}/></button></div><ExportEventKit url={deckUrl} title="Export & Event Kit"/></div>{modal&&<div className="inquiry-overlay" onClick={event=>{if(event.target===event.currentTarget)setModal(false)}}><section className="inquiry-modal" role="dialog" aria-modal="true" aria-labelledby="booking-title" onKeyDown={event=>{if(event.key==='Escape')setModal(false)}}><button aria-label="Close inquiry form" onClick={()=>setModal(false)}><X size={17}/></button>{sent?<div className="success-message"><span><Check size={20}/></span><h2>Your note is on its way.</h2><p>Thanks for reaching out. {deck.name.split(' ')[0]} will be in touch soon.</p></div>:<><span className="eyebrow">LET&apos;S MAKE SOMETHING GOOD</span><h2 id="booking-title">Tell me what you have in mind.</h2><p>A few details are plenty. We&apos;ll take it from there.</p><form onSubmit={sendInquiry}><label>Brand or team name<input autoFocus value={brand} onChange={event=>setBrand(event.target.value)} required maxLength={120}/></label><label>Your work email<input type="email" value={email} onChange={event=>setEmail(event.target.value)} required maxLength={254}/></label><label>Package of interest<select value={selectedPackage||packages[0]||''} onChange={event=>setSelectedPackage(event.target.value)} required>{packages.map((item,index)=><option key={`${item}-${index}`} value={item}>{packageLabel(item)}</option>)}</select></label><label>Campaign timeline<select value={campaignTimeline} onChange={event=>setCampaignTimeline(event.target.value)}><option>Flexible</option><option>Within 2 weeks</option><option>Within 1 month</option><option>1–3 months</option><option>Specific date / discuss</option></select></label><label>A little about the project<textarea value={message} onChange={event=>setMessage(event.target.value)} required maxLength={4000}/></label>{error&&<p role="alert" className="auth-error">{error}</p>}<button type="submit" disabled={busy}>{busy?'Sending…':'Send campaign note'}</button></form></>}</section></div>}</main>
}
