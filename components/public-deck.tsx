'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ArrowRight, Check, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import ExportEventKit from '@/components/export-event-kit'

type Deck = { name: string; niche: string; bio: string; followers: string; views: string; engagement: string; location: string; packages: string[] | string; email: string; whatsapp: string; theme: string; typography?: string; boldHeadings?: boolean; textColor?: string; autoContrast?: boolean; pillars?: string[]; pitch?: string; photoFrame?: 'arch' | 'circle' | 'rounded' | 'sharp' | 'pill' | 'banner' | 'oval' | 'diamond' | 'hexagon' | 'angled' | 'polaroid' | 'wave'; photoSize?: 'mini' | 'compact' | 'medium' | 'standard' | 'large' | 'hero' | 'monumental' | 'full'; photoFit?: 'face' | 'center' | 'contain'; photoUrl?: string }
export default function PublicDeck({ deck, deckId, demo = false }: { deck: Deck; deckId?: string; demo?: boolean }) {
  const [modal, setModal] = useState(false)
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [brand, setBrand] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('print') === '1') window.setTimeout(() => window.print(), 600)
    if (!deckId || demo) return
    const supabase = createClient()
    void supabase.from('vibedeck_views').insert({ deck_id: deckId, source: typeof navigator !== 'undefined' && /Mobi/i.test(navigator.userAgent) ? 'mobile' : 'desktop' })
  }, [deckId, demo])
  const sendInquiry = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy(true); setError('')
    if (demo || !deckId) { setSent(true); setBusy(false); return }
    const supabase = createClient()
    const { error: insertError } = await supabase.from('vibedeck_inquiries').insert({ deck_id: deckId, brand_name: brand.trim(), email: email.trim(), message: message.trim() })
    if (insertError) setError('We could not send your note just now. Please try again.')
    else setSent(true)
    setBusy(false)
  }
  const packages = Array.isArray(deck.packages) ? deck.packages : deck.packages.split('\n').filter(Boolean)
  const inkStyle = deck.autoContrast === false && deck.textColor ? { '--deck-ink': deck.textColor } as React.CSSProperties : undefined
  const deckUrl = typeof window === 'undefined' ? '/deck/sofia-laurent' : `${window.location.origin}${window.location.pathname}`
  return <main className={`deck-public ${deck.theme} font-${deck.typography||'vogue'} ${deck.boldHeadings?'bold-headings':''}`} style={inkStyle}><header className="public-deck-nav"><Link href="/" className="wordmark"><span className="brand-symbol">v.</span> vibedeck</Link><span>CREATOR MEDIA KIT</span></header><div className="public-deck-content"><section className={`public-cover ${deck.theme} frame-${deck.photoFrame||'arch'} size-${deck.photoSize||'standard'}`}>{deck.photoFrame==='banner'&&<div className={`public-cover-banner photo-fit-${deck.photoFit||'face'}`}><Image src={deck.photoUrl||"/images/creator-editorial.png"} alt={`Portrait of ${deck.name}`} fill sizes="(max-width:680px) 100vw, 900px" unoptimized={Boolean(deck.photoUrl)}/></div>}<div className="public-cover-copy"><span>{deck.niche.toUpperCase()}</span><h1>{deck.name}</h1><p>Thoughtful stories.<br/>Real connection.</p></div><div className={`public-cover-image frame-${deck.photoFrame||'arch'} photo-size-${deck.photoSize||'standard'} photo-fit-${deck.photoFit||'face'}`}><Image src={deck.photoUrl||"/images/creator-editorial.png"} alt={`Portrait for ${deck.name}'s creator media kit`} fill priority sizes="(max-width:680px) 65vw, 360px" unoptimized={Boolean(deck.photoUrl)}/></div></section><section className="public-bio"><h2>A little about me</h2><p>{deck.bio}</p></section>{deck.pillars?.length?<section className="public-pillars" aria-labelledby="public-pillars-title"><h2 id="public-pillars-title">Signature content pillars</h2><div className="deck-pillar-list">{deck.pillars.map((pillar,index)=><span key={`${pillar}-${index}`}>{pillar}</span>)}</div></section>:null}<section className="public-stats"><div><strong>{deck.followers}</strong><span>COMMUNITY</span></div><div><strong>{deck.views}</strong><span>AVERAGE VIEWS</span></div><div><strong>{deck.engagement}</strong><span>ENGAGEMENT</span></div><div><strong style={{fontSize:17}}>{deck.location.split(' · ')[0]}</strong><span>TOP AUDIENCE</span></div></section><section className="public-packages"><h2>Ways we could work together</h2>{packages.map((item,index)=><div className="public-package" key={`${item}-${index}`}><span>{item}</span><strong>{item.match(/\$[\d,]+/)?.[0] ?? 'Let’s talk'}</strong></div>)}</section><section className="public-brands"><span>PAST PARTNERSHIPS</span><b>glossier.</b><b>rhode</b><b>OLAPLEX</b></section><div className="public-cta"><button onClick={()=>{setModal(true);setSent(false)}}>Partner with {deck.name.split(' ')[0]} <ArrowRight size={14}/></button></div><ExportEventKit url={deckUrl} title="Export & Event Kit"/></div>{modal&&<div className="inquiry-overlay" onClick={event=>{if(event.target===event.currentTarget)setModal(false)}}><section className="inquiry-modal"><button aria-label="Close inquiry form" onClick={()=>setModal(false)}><X size={17}/></button>{sent?<div className="success-message"><span><Check size={20}/></span><h2>Your note is on its way.</h2><p>Thanks for reaching out. {deck.name.split(' ')[0]} will be in touch soon.</p></div>:<><span className="eyebrow">LET&apos;S MAKE SOMETHING GOOD</span><h2>Tell me what you have in mind.</h2><p>A few details are plenty. We&apos;ll take it from there.</p><form onSubmit={sendInquiry}><label>Brand or team name<input value={brand} onChange={event=>setBrand(event.target.value)} required maxLength={120}/></label><label>Your work email<input type="email" value={email} onChange={event=>setEmail(event.target.value)} required maxLength={254}/></label><label>A little about the project<textarea value={message} onChange={event=>setMessage(event.target.value)} required maxLength={4000}/></label>{error&&<p role="alert" className="auth-error">{error}</p>}<button type="submit" disabled={busy}>{busy?'Sending…':'Send campaign note'}</button></form></>}</section></div>}</main>
}
