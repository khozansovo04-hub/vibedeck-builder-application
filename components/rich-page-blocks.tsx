'use client'

import { PanelsTopLeft, Plus, Quote, ShoppingBag, Video } from 'lucide-react'
import type { MagazineBlock, MagazinePage } from '@/lib/magazine'

export default function RichPageBlocks({ page, onAdd, onUpdate, onRemove, onChooseImage, onChoosePageImage }: {
  page: MagazinePage
  onAdd: (pageId: string, type: MagazineBlock['type']) => void
  onUpdate: (pageId: string, block: MagazineBlock) => void
  onRemove: (pageId: string, blockId: string) => void
  onChooseImage: (pageId: string, blockId: string) => void
  onChoosePageImage: (pageId: string) => void
}) {
  return <div className="magazine-page-blocks"><div className="magazine-image-field"><span>Page artwork</span><button type="button" onClick={() => onChoosePageImage(page.id)}>{page.imageUrl ? 'Replace page image' : 'Add page image'}</button>{page.imageUrl && <img src={page.imageUrl} alt="Selected page artwork"/>}</div><div className="magazine-block-tools"><span>RICH ELEMENTS</span><div><button type="button" onClick={() => onAdd(page.id, 'quote')}><Quote/>Pull quote</button><button type="button" onClick={() => onAdd(page.id, 'logos')}><PanelsTopLeft/>Logo grid</button><button type="button" onClick={() => onAdd(page.id, 'video')}><Video/>Video</button><button type="button" onClick={() => onAdd(page.id, 'product')}><ShoppingBag/>Product</button></div></div>
    {(page.blocks ?? []).map(block => <fieldset className="magazine-rich-block" key={block.id}><legend>{block.type === 'quote' ? 'Pull Quote' : block.type === 'logos' ? 'Brand Partner Logos' : block.type === 'video' ? `${block.provider} Embed` : 'Shoppable Product'}</legend>
      {block.type === 'quote' && <><label>Quote<textarea maxLength={500} value={block.quote} onChange={event => onUpdate(page.id, { ...block, quote: event.target.value })}/></label><label>Attribution<input maxLength={100} value={block.attribution} onChange={event => onUpdate(page.id, { ...block, attribution: event.target.value })}/></label></>}
      {block.type === 'logos' && <label>Partner names, separated by commas<input maxLength={300} value={block.brands.join(', ')} onChange={event => onUpdate(page.id, { ...block, brands: event.target.value.split(',').map(name => name.trim()).filter(Boolean).slice(0, 12) })}/></label>}
      {block.type === 'video' && <><p className="magazine-block-note">Use the media picker to add or replace the YouTube, TikTok, or Instagram embed.</p><button type="button" className="magazine-inline-add" onClick={() => onChooseImage(page.id, block.id)}><Plus/>Choose or replace video</button></>}
      {block.type === 'product' && <><button type="button" className="magazine-inline-add" onClick={() => onChooseImage(page.id, block.id)}>Choose product photo</button><label>Product name<input maxLength={100} value={block.name} onChange={event => onUpdate(page.id, { ...block, name: event.target.value })}/></label><label>Price<input maxLength={30} value={block.price} placeholder="$48" onChange={event => onUpdate(page.id, { ...block, price: event.target.value })}/></label><label>Buy Now URL<input type="url" maxLength={1200} value={block.buyUrl} placeholder="https://…" onChange={event => onUpdate(page.id, { ...block, buyUrl: event.target.value })}/></label></>}
      <button type="button" className="magazine-remove-block" onClick={() => onRemove(page.id, block.id)}>Remove block</button>
    </fieldset>)}
  </div>
}
