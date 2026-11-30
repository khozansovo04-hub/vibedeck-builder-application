'use client'

import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { MAGAZINE_TEMPLATES, type MagazinePage } from '@/lib/magazine'

type Props = {
  pages: MagazinePage[]
  limit: number
  onAdd: () => void
  onUpdate: (id: string, key: 'title' | 'content' | 'template' | 'imageUrl', value: string) => void
  onMove: (index: number, direction: -1 | 1) => void
  onRemove: (id: string) => void
}

export default function MagazineEditor({ pages, limit, onAdd, onUpdate, onMove, onRemove }: Props) {
  const nextTier = limit < 20 ? 'Upgrade for up to 20 pages' : limit < 50 ? 'Upgrade for up to 50 pages' : 'Maximum plan limit'

  return <section className="magazine-editor editor-group" aria-labelledby="magazine-pages-title">
    <div className="editor-group-head"><h2 id="magazine-pages-title">MAGAZINE PAGES</h2><span>{pages.length} / {limit} PAGES</span></div>
    <p className="magazine-page-counter" role="status">{pages.length} / {limit} pages used{limit < 50 ? ` — ${nextTier}` : ''}</p>
    {pages.map((page, index) => <article className="magazine-page-editor" key={page.id}>
      <div className="magazine-page-editor-head"><span>PAGE {index + 1}</span><div>
        <button type="button" aria-label={`Move ${page.title || `page ${index + 1}`} up`} onClick={() => onMove(index, -1)} disabled={index === 0}><ArrowUp size={14}/></button>
        <button type="button" aria-label={`Move ${page.title || `page ${index + 1}`} down`} onClick={() => onMove(index, 1)} disabled={index === pages.length - 1}><ArrowDown size={14}/></button>
        <button type="button" aria-label={`Delete ${page.title || `page ${index + 1}`}`} onClick={() => onRemove(page.id)}><Trash2 size={14}/></button>
      </div></div>
      <label>Page layout<select value={page.template ?? (index === 0 ? 'cover' : index === pages.length - 1 ? 'back-cover' : 'feature')} onChange={event => onUpdate(page.id, 'template', event.target.value)}>{MAGAZINE_TEMPLATES.map(template => <option key={template.id} value={template.id}>{template.label}</option>)}</select></label>
      <label>Page title<input maxLength={80} value={page.title} onChange={event => onUpdate(page.id, 'title', event.target.value)}/></label>
      <label>Story / captions<textarea maxLength={3000} value={page.content} onChange={event => onUpdate(page.id, 'content', event.target.value)}/></label>
      <label>Optional image URL<input type="url" maxLength={1200} placeholder="https://…" value={page.imageUrl ?? ''} onChange={event => onUpdate(page.id, 'imageUrl', event.target.value)}/></label>
    </article>)}
    <button type="button" className="magazine-add-page" onClick={onAdd}><Plus size={14}/> Add Magazine Page</button>
  </section>
}
