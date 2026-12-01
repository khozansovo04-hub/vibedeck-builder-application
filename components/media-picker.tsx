'use client'

import { useEffect, useMemo, useRef, useState, type DragEvent, type ChangeEvent } from 'react'
import { ImagePlus, Link2, LoaderCircle, Search, UploadCloud, X } from 'lucide-react'

export type MediaSelection = { kind: 'image'; url: string } | { kind: 'video'; url: string; provider: 'youtube' | 'tiktok' | 'instagram' }
type StockPhoto = { id: string; url: string; thumb: string; alt: string; category: string; credit?: string; creditUrl?: string }
type Props = { open: boolean; plan: string | null; onClose: () => void; onSelect: (selection: MediaSelection) => void; onUpgrade: (message: string) => void; onSignIn: () => void }

const categories = ['Fashion', 'Beauty', 'Lifestyle', 'Tech', 'Travel', 'Interiors']
const photos: StockPhoto[] = [
  ['Fashion','photo-1483985988355-763728e1935b','Fashion editorial portrait'],['Fashion','photo-1539109136881-3be0616acf4b','Runway-inspired tailoring'],['Fashion','photo-1529139574466-a303027c1d8b','Modern fashion look'],['Fashion','photo-1490481651871-ab68de25d43d','Curated wardrobe'],['Fashion','photo-1485230895905-ec40ba36b9bc','Street style portrait'],['Fashion','photo-1534528741775-53994a69daeb','Studio fashion portrait'],
  ['Beauty','photo-1596462502278-27bfdc403348','Beauty essentials'],['Beauty','photo-1526045478516-99145907023c','Skincare and flowers'],['Beauty','photo-1608248543803-ba4f8c70ae0b','Skincare bottle'],['Beauty','photo-1611930022073-b7a4ba5fcccd','Beauty product flatlay'],['Beauty','photo-1570172619644-dfd03ed5d881','Spa and skincare'],['Beauty','photo-1601049541289-9b1b7bbbfe19','Makeup essentials'],
  ['Lifestyle','photo-1499209974431-9dddcece7f88','Slow morning journal'],['Lifestyle','photo-1511988617509-a57c8a288659','Friends outdoors'],['Lifestyle','photo-1506126613408-eca07ce68773','Mindful wellness'],['Lifestyle','photo-1494438639946-1ebd1d20bf85','Thoughtful home ritual'],['Lifestyle','photo-1517841905240-472988babdf9','Lifestyle portrait'],['Lifestyle','photo-1500530855697-b586d89ba3ee','Golden-hour landscape'],
  ['Tech','photo-1519389950473-47ba0277781c','Creative team collaboration'],['Tech','photo-1498050108023-c5249f4df085','Modern workspace'],['Tech','photo-1518770660439-4636190af475','Technology detail'],['Tech','photo-1516321318423-f06f85e504b3','Laptop and digital work'],['Tech','photo-1550745165-9bc0b252726f','Retro technology'],['Tech','photo-1485827404703-89b55fcc595e','Innovative product'],
  ['Travel','photo-1530789253388-582c481c54b0','Coastal travel escape'],['Travel','photo-1500534623283-312aade485b7','Mountain travel landscape'],['Travel','photo-1516483638261-f4dbaf036963','Italian coastline'],['Travel','photo-1501785888041-af3ef285b470','Alpine lake retreat'],['Travel','photo-1464822759023-fed622ff2c3b','Mountain range'],['Travel','photo-1488646953014-85cb44e25828','Travel journal'],
  ['Interiors','photo-1616486338812-3dadae4b4ace','Warm modern living room'],['Interiors','photo-1600210492486-724fe5c67fb0','Quiet interior detail'],['Interiors','photo-1618221195710-dd6b41faaea6','Minimalist home styling'],['Interiors','photo-1615874694520-474822394e73','Natural interior palette'],['Interiors','photo-1600607687939-ce8a6c25118c','Architectural living space'],['Interiors','photo-1616486029423-aaa4789e8c9a','Considered interior styling'],
].map(([category,id,alt]) => ({ category, id, alt, url: `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1600&q=82`, thumb: `https://images.unsplash.com/${id}?auto=format&fit=crop&w=500&q=72` }))

function videoSelection(raw: string): MediaSelection | null {
  try {
    const value = new URL(raw)
    if (value.hostname === 'youtu.be' || value.hostname.endsWith('youtube.com')) {
      const videoId = value.hostname === 'youtu.be' ? value.pathname.slice(1) : value.pathname === '/watch' ? value.searchParams.get('v') : value.pathname.split('/').filter(Boolean).at(-1)
      return videoId ? { kind: 'video', provider: 'youtube', url: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}` } : null
    }
    if (value.hostname.endsWith('tiktok.com')) {
      const videoId = value.pathname.match(/\/video\/(\d+)/)?.[1]
      return videoId ? { kind: 'video', provider: 'tiktok', url: `https://www.tiktok.com/embed/v2/${videoId}` } : null
    }
    if (value.hostname === 'instagram.com' || value.hostname === 'www.instagram.com') {
      const match = value.pathname.match(/\/(reel|p|tv)\/([\w-]+)/)
      return match ? { kind: 'video', provider: 'instagram', url: `https://www.instagram.com/${match[1]}/${match[2]}/embed` } : null
    }
  } catch { return null }
  return null
}

async function compressPhoto(file: File) {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Your browser could not prepare this photo.')
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return new Promise<File>((resolve, reject) => canvas.toBlob(blob => {
    if (!blob) return reject(new Error('Your browser could not compress this photo.'))
    resolve(new File([blob], `${file.name.replace(/\.[^.]+$/, '') || 'photo'}.webp`, { type: 'image/webp' }))
  }, 'image/webp', .8))
}

export default function MediaPicker({ open, plan, onClose, onSelect, onUpgrade, onSignIn }: Props) {
  const [tab, setTab] = useState<'upload' | 'stock' | 'url'>('upload')
  const [category, setCategory] = useState('Fashion')
  const [query, setQuery] = useState('')
  const [remotePhotos, setRemotePhotos] = useState<StockPhoto[]>([])
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [uploadUsage, setUploadUsage] = useState<{ used: number; limit: number | null } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const free = !plan || plan === 'free'
  const visiblePhotos = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    if (remotePhotos.length) return remotePhotos
    const source = normalizedQuery ? photos : photos.filter(photo => photo.category === category)
    return normalizedQuery ? source.filter(photo => `${photo.alt} ${photo.category}`.toLowerCase().includes(normalizedQuery)) : source
  }, [category, query, remotePhotos])

  useEffect(() => {
    if (!open) return
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape' && !uploading) onClose() }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [open, onClose, uploading])

  useEffect(() => {
    if (!open || !query.trim()) { setRemotePhotos([]); return }
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/media/stock?query=${encodeURIComponent(query.trim())}`)
        const result = await response.json() as { photos?: Omit<StockPhoto, 'category'>[] }
        if (result.photos?.length) setRemotePhotos(result.photos.map(photo => ({ ...photo, category })))
      } catch { setRemotePhotos([]) }
    }, 350)
    return () => window.clearTimeout(timer)
  }, [open, query, category])

  if (!open) return null

  const selectUrl = (value: string) => { onSelect({ kind: 'image', url: value }); onClose() }
  const handleFiles = async (files: FileList | File[]) => {
    const file = files[0]
    if (!file) return
    if (!['image/jpeg','image/png','image/webp'].includes(file.type)) { setError('Choose a JPG, PNG, or WebP photo.'); return }
    setError('')
    setUploading(true)
    try {
      const compressed = await compressPhoto(file)
      const body = new FormData()
      body.set('file', compressed)
      const response = await fetch('/api/media/upload', { method: 'POST', body, credentials: 'same-origin' })
      const result = await response.json() as { url?: string; error?: string; reason?: string; used?: number; limit?: number | null }
      if (!response.ok) {
        if (result.reason === 'upload-limit') onUpgrade(result.error || 'Upgrade your plan to add more custom photos.')
        else if (response.status === 401) { onClose(); onSignIn() }
        else setError(result.error || 'Upload failed.')
        return
      }
      setUploadUsage({ used: result.used ?? 1, limit: result.limit ?? null })
      selectUrl(result.url!)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'We could not upload that photo.')
    } finally { setUploading(false) }
  }
  const onFileInput = (event: ChangeEvent<HTMLInputElement>) => { if (event.target.files) void handleFiles(event.target.files); event.target.value = '' }
  const onDrop = (event: DragEvent<HTMLDivElement>) => { event.preventDefault(); setDragging(false); void handleFiles(event.dataTransfer.files) }
  const submitUrl = () => {
    const embedded = videoSelection(url.trim())
    if (embedded) {
      if (free) { onUpgrade('Video embeds are included with Creator Pro and Agency. Choose a plan to add this embed.'); return }
      onSelect(embedded)
      onClose()
      return
    }
    try {
      const image = new URL(url.trim())
      if (!['http:', 'https:'].includes(image.protocol)) throw new Error()
      onSelect({ kind: 'image', url: image.href })
      onClose()
    } catch { setError('Paste a valid image URL or a YouTube, TikTok, or Instagram Reel link.') }
  }

  return <div className="media-picker-overlay" onMouseDown={event => { if (event.target === event.currentTarget && !uploading) onClose() }}>
    <section className="media-picker" role="dialog" aria-modal="true" aria-labelledby="media-picker-title">
      <header className="media-picker-header"><div><span className="media-picker-eyebrow">VIBEDECK STUDIO</span><h2 id="media-picker-title">Add media</h2><p>Choose a photo or bring your story to life.</p></div><button type="button" aria-label="Close media picker" onClick={onClose} disabled={uploading}><X/></button></header>
      <div className="media-picker-tabs" role="tablist" aria-label="Media source"><button role="tab" aria-selected={tab === 'upload'} className={tab === 'upload' ? 'active' : ''} onClick={() => { setTab('upload'); setError('') }}><UploadCloud/>Upload Photo</button><button role="tab" aria-selected={tab === 'stock'} className={tab === 'stock' ? 'active' : ''} onClick={() => { setTab('stock'); setError('') }}><ImagePlus/>Stock Photos</button><button role="tab" aria-selected={tab === 'url'} className={tab === 'url' ? 'active' : ''} onClick={() => { setTab('url'); setError('') }}><Link2/>Paste URL / Embed</button></div>
      <div className="media-picker-content">
        {tab === 'upload' && <div className={`media-upload-drop ${dragging ? 'dragging' : ''}`} onDragOver={event => { event.preventDefault(); setDragging(true) }} onDragLeave={() => setDragging(false)} onDrop={onDrop}>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={onFileInput} hidden/>
          {uploading ? <><LoaderCircle className="media-upload-spinner"/><strong>Optimizing your photo…</strong><span>Compressing for faster magazine loading</span></> : <><span className="media-upload-icon"><UploadCloud/></span><strong>Drop your image here</strong><span>JPG, PNG, or WebP · automatically optimized</span><button type="button" onClick={() => fileRef.current?.click()}>Browse files</button></>}
          {uploadUsage && <small>{uploadUsage.used} of {uploadUsage.limit ?? 'unlimited'} custom uploads used</small>}
        </div>}
        {tab === 'stock' && <><div className="media-stock-search"><Search/><input aria-label="Search stock photos" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search the editorial library"/></div><div className="media-categories" role="group" aria-label="Filter stock photos">{categories.map(item => <button type="button" key={item} className={category === item ? 'active' : ''} onClick={() => { setCategory(item); setRemotePhotos([]) }}>{item}</button>)}</div><div className="media-stock-grid">{visiblePhotos.map(photo => <div className="media-stock-card" key={photo.id}><button type="button" onClick={() => selectUrl(photo.url)} aria-label={`Use ${photo.alt}`}><img src={photo.thumb} alt={photo.alt} loading="lazy"/><span>{photo.alt}</span></button>{photo.credit && photo.creditUrl && <a href={`${photo.creditUrl}?utm_source=vibedeck&utm_medium=referral`} target="_blank" rel="noreferrer">Photo by {photo.credit}</a>}</div>)}</div><p className="media-stock-credit">A handpicked editorial library is always available. Search adds Unsplash results when an access key is configured. Fallback photography via <a href="https://unsplash.com/?utm_source=vibedeck&utm_medium=referral" target="_blank" rel="noreferrer">Unsplash</a>.</p></>}
        {tab === 'url' && <div className="media-url-panel"><label htmlFor="media-url">Image URL or video link</label><input id="media-url" type="url" value={url} onChange={event => { setUrl(event.target.value); setError('') }} placeholder="https://…"/><p>Paste a direct image URL or a YouTube, TikTok, or Instagram Reel link.</p><button type="button" onClick={submitUrl}>Add to deck</button></div>}
        {error && <p className="media-picker-error" role="alert">{error}</p>}
      </div>
    </section>
  </div>
}
