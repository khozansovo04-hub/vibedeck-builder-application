'use client'

import { ArrowDown, ArrowUp, ImagePlus, Plus, Quote, Trash2, Video, ShoppingBag, PanelsTopLeft } from 'lucide-react'
import { MAGAZINE_TEMPLATES, type MagazineBlock, type MagazinePage } from '@/lib/magazine'

type Props = {
  pages: MagazinePage[]
  limit: number
  plan: string | null
  onAdd: () => void
  onUpdate: (id: string, key: 'title' | 'content' | 'template' | 'imageUrl', value: string) => void
  onMove: (index: number, direction: -1 | 1) => void
  onRemove: (id: string) => void
  onAddBlock: (pageId: string, type: MagazineBlock['type']) => void
  onUpdateBlock: (pageId: string, block: MagazineBlock) => void
  onRemoveBlock: (pageId: string, blockId: string) => void
  onChooseImage: (pageId: string, blockId?: string) => void
  onAddImage: (pageId: string) => void
}

export default function MagazineEditor({ pages, limit, plan, onAdd, onUpdate, onMove, onRemove, onAddBlock, onUpdateBlock, onRemoveBlock, onChooseImage, onAddImage }: Props) {
  const nextTier = limit < 20 ? 'Upgrade for up to 20 pages' : limit < 50 ? 'Upgrade for up to 50 pages' : 'Maximum plan limit'
  const isAgency = plan === 'agency'
  const hasVideo = plan === 'pro' || isAgency
  return <section className="magazine-editor editor-group" aria-labelledby="magazine-pages-title">
    <div className="editor-group-head"><h2 id="magazine-pages-title">MAGAZINE PAGES</h2><span>{pages.length} / {limit} PAGES</span></div>
    <p className="magazine-page-counter" role="status">{pages.length} / {limit} pages used{limit < 50 ? ` — ${nextTier}` : ''}</p>
    {pages.map((page, index) => <article className="magazine-page-editor" key={page.id}>
      <div className="magazine-page-editor-head"><span>PAGE {index + 1}</span><div><button type="button" aria-label={`Move ${page.title || `page ${index + 1}`} up`} onClick={() => onMove(index, -1)} disabled={index === 0}><ArrowUp/></button><button type="button" aria-label={`Move ${page.title || `page ${index + 1}`} down`} onClick={() => onMove(index, 1)} disabled={index === pages.length - 1}><ArrowDown/></button><button type="button" aria-label={`Delete ${page.title || `page ${index + 1}`}`} onClick={() => onRemove(page.id)}><Trash2/></button></div></div>
      <label>Page layout<select value={page.template ?? (index === 0 ? 'cover' : index === pages.length - 1 ? 'back-cover' : 'feature')} onChange={event => onUpdate(page.id, 'template', event.target.value)}>{MAGAZINE_TEMPLATES.map(template => <option key={template.id} value={template.id}>{template.label}</option>)}</select></label>
      <label>Page title<input maxLength={80} value={page.title} onChange={event => onUpdate(page.id, 'title', event.target.value)}/></label>
      <label>Story / captions<textarea maxLength={3000} value={page.content} onChange={event => onUpdate(page.id, 'content', event.target.value)}/></label>
      <div className="magazine-image-field"><span>Page artwork</span><button type="button" onClick={() => onChooseImage(page.id)}><ImagePlus/>{page.imageUrl ? 'Replace page image' : 'Add page image'}</button>{page.imageUrl && <img src={page.imageUrl} alt="Selected page artwork"/>}<button type="button" onClick={() => onAddImage(page.id)}><ImagePlus/>Add canvas image</button></div>
      <div className="magazine-block-tools"><span>ADD A RICH ELEMENT</span><div><button type="button" onClick={() => onAddBlock(page.id, 'quote')}><Quote/>Pull quote</button><button type="button" onClick={() => onAddBlock(page.id, 'logos')}><PanelsTopLeft/>Logo grid</button><button type="button" onClick={() => onAddBlock(page.id, 'video')}><Video/>Video</button><button type="button" onClick={() => onAddBlock(page.id, 'product')}><ShoppingBag/>Product</button></div></div>
      {(page.blocks ?? []).map(block => <fieldset className="magazine-rich-block" key={block.id}><legend>{block.type === 'quote' ? 'Pull Quote' : block.type === 'logos' ? 'Brand Partner Logos' : block.type === 'video' ? `${block.provider} Embed` : 'Shoppable Product'}</legend>
        {block.type === 'quote' && <><label>Quote<textarea maxLength={500} value={block.quote} onChange={event => onUpdateBlock(page.id, { ...block, quote: event.target.value })}/></label><label>Attribution<input maxLength={100} value={block.attribution} onChange={event => onUpdateBlock(page.id, { ...block, attribution: event.target.value })}/></label></>}
        {block.type === 'logos' && <label>Partner names, separated by commas<input maxLength={300} value={block.brands.join(', ')} onChange={event => onUpdateBlock(page.id, { ...block, brands: event.target.value.split(',').map(brand => brand.trim()).filter(Boolean).slice(0, 12) })}/></label>}
        {block.type === 'video' && <><p className="magazine-block-note">Add a link in the media picker to embed YouTube, TikTok, or Instagram Reels.</p><button type="button" className="magazine-inline-add" onClick={() => onChooseImage(page.id, block.id)}>Choose or replace video</button></>}
        {block.type === 'product' && <><button type="button" className="magazine-inline-add" onClick={() => onChooseImage(page.id, block.id)}><ImagePlus/>Choose product photo</button><label>Product name<input maxLength={100} value={block.name} onChange={event => onUpdateBlock(page.id, { ...block, name: event.target.value })}/></label><label>Price<input maxLength={30} value={block.price} placeholder="$48" onChange={event => onUpdateBlock(page.id, { ...block, price: event.target.value })}/></label><label>Buy Now URL<input type="url" maxLength={1200} value={block.buyUrl} placeholder="https://…" onChange={event => onUpdateBlock(page.id, { ...block, buyUrl: event.target.value })}/></label></>}
        <button type="button" className="magazine-remove-block" onClick={() => onRemoveBlock(page.id, block.id)}>Remove block</button>
      </fieldset>)}
    </article>)}
    <button type="button" className="magazine-add-page" onClick={onAdd}><Plus/> Add Magazine Page</button>
  </section>
}
