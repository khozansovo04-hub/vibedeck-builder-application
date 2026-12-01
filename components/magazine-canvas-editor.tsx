'use client'

import { useRef, useState, type PointerEvent as ReactPointerEvent, type CSSProperties } from 'react'
import Image from 'next/image'
import { ArrowDown, ArrowUp, Copy, ImagePlus, RotateCcw, Trash2 } from 'lucide-react'
import type { MagazineBlock, MagazineCanvasImage, MagazineCanvasText, MagazineLayout, MagazinePage } from '@/lib/magazine'

type Props = {
  page: MagazinePage
  index: number
  total: number
  onChange: (page: MagazinePage) => void
  onAddImage: (imageId?: string) => void
  onDeleteBlock: (blockId: string) => void
}
type CanvasItem = { id: string; layout?: MagazineLayout; type: 'title' | 'content' | 'background' | 'block' | 'image' | 'text'; block?: MagazineBlock; image?: MagazineCanvasImage; text?: MagazineCanvasText }
const defaults: Record<CanvasItem['type'], MagazineLayout> = {
  title: { x: 8, y: 19, width: 68, height: 17, z: 3 },
  content: { x: 8, y: 40, width: 58, height: 34, z: 2 },
  background: { x: 0, y: 0, width: 100, height: 100, z: 0 },
  block: { x: 54, y: 42, width: 38, height: 20, z: 4 },
  image: { x: 60, y: 18, width: 30, height: 54, z: 4 },
  text: { x: 20, y: 26, width: 42, height: 16, z: 5 },
}
const layoutOf = (item: CanvasItem) => ({ ...defaults[item.type], ...(item.layout ?? {}) })

function CanvasText({ value, onChange, placeholder, className = '' }: { value: string; onChange: (value: string) => void; placeholder: string; className?: string }) {
  return <textarea className={`magazine-canvas-text ${className}`} aria-label={placeholder} placeholder={placeholder} value={value} onChange={event => onChange(event.target.value)} onPointerDown={event => event.stopPropagation()} />
}

export default function MagazineCanvasEditor({ page, index, total, onChange, onAddImage, onDeleteBlock }: Props) {
  const [selected, setSelected] = useState<string | null>(null)
  const [guides, setGuides] = useState<{ x?: number; y?: number }>({})
  const dragRef = useRef<{ id: string; mode: 'move' | 'resize'; anchor: string; startX: number; startY: number; rect: DOMRect; layout: MagazineLayout } | null>(null)
  const pageRef = useRef<HTMLElement>(null)
  const blocks = page.blocks ?? []
  const images = page.canvasImages ?? []
  const texts = page.canvasTexts ?? []
  const items: CanvasItem[] = [
    { id: 'title', type: 'title', layout: page.layout?.title },
    { id: 'content', type: 'content', layout: page.layout?.content },
    ...(page.imageUrl ? [{ id: 'background', type: 'background' as const, layout: page.layout?.background }] : []),
    ...blocks.map((block, blockIndex) => ({ id: block.id, type: 'block' as const, block, layout: page.layout?.[block.id] ?? { ...defaults.block, x: blockIndex % 2 ? 54 : 10, y: 60 + Math.floor(blockIndex / 2) * 18, width: 38, height: 18, z: 4 + blockIndex } })),
    ...images.map(image => ({ id: image.id, type: 'image' as const, image, layout: page.layout?.[image.id] })),
    ...texts.map(text => ({ id: text.id, type: 'text' as const, text, layout: page.layout?.[text.id] })),
  ]
  const setLayout = (id: string, layout: MagazineLayout) => onChange({ ...page, layout: { ...page.layout, [id]: layout } })
  const removeItem = (item: CanvasItem) => {
    if (item.type === 'title') onChange({ ...page, title: '' })
    else if (item.type === 'content') onChange({ ...page, content: '' })
    else if (item.type === 'background') onChange({ ...page, imageUrl: '' })
    else if (item.type === 'block') onDeleteBlock(item.id)
    else if (item.type === 'text') onChange({ ...page, canvasTexts: texts.filter(text => text.id !== item.id) })
    else onChange({ ...page, canvasImages: images.filter(image => image.id !== item.id) })
    setSelected(null)
  }
  const updateText = (key: 'title' | 'content', value: string) => onChange({ ...page, [key]: value })
  const updateBlock = (block: MagazineBlock) => onChange({ ...page, blocks: blocks.map(item => item.id === block.id ? block : item) })
  const updateImage = (id: string, patch: Partial<MagazineCanvasImage>) => onChange({ ...page, canvasImages: images.map(image => image.id === id ? { ...image, ...patch } : image) })
  const startPointer = (event: ReactPointerEvent<HTMLElement>, item: CanvasItem, mode: 'move' | 'resize', anchor = 'se') => {
    event.preventDefault()
    event.stopPropagation()
    const rect = pageRef.current?.getBoundingClientRect()
    if (!rect) return
    setSelected(item.id)
    dragRef.current = { id: item.id, mode, anchor, startX: event.clientX, startY: event.clientY, rect, layout: layoutOf(item) }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const movePointer = (event: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current
    if (!drag) return
    const dx = (event.clientX - drag.startX) / drag.rect.width * 100
    const dy = (event.clientY - drag.startY) / drag.rect.height * 100
    const next = drag.mode === 'move'
      ? { ...drag.layout, x: Math.max(0, Math.min(100 - drag.layout.width, drag.layout.x + dx)), y: Math.max(0, Math.min(100 - drag.layout.height, drag.layout.y + dy)) }
      : { ...drag.layout }
    if (drag.mode === 'resize') {
      if (drag.anchor.includes('w')) { next.width = Math.max(8, Math.min(drag.layout.width - dx, drag.layout.x + drag.layout.width)); next.x = drag.layout.x + drag.layout.width - next.width }
      if (drag.anchor.includes('e')) next.width = Math.max(8, Math.min(100 - drag.layout.x, drag.layout.width + dx))
      if (drag.anchor.includes('n')) { next.height = Math.max(8, Math.min(drag.layout.height - dy, drag.layout.y + drag.layout.height)); next.y = drag.layout.y + drag.layout.height - next.height }
      if (drag.anchor.includes('s')) next.height = Math.max(8, Math.min(100 - drag.layout.y, drag.layout.height + dy))
    }
    const centerX = next.x + next.width / 2
    const centerY = next.y + next.height / 2
    const xGuide = Math.abs(centerX - 50) < 2 ? 50 : Math.abs(next.x - 5) < 2 ? 5 : Math.abs(next.x + next.width - 95) < 2 ? 95 : undefined
    const yGuide = Math.abs(centerY - 50) < 2 ? 50 : Math.abs(next.y - 5) < 2 ? 5 : Math.abs(next.y + next.height - 95) < 2 ? 95 : undefined
    if (xGuide !== undefined) next.x = xGuide === 50 ? 50 - next.width / 2 : xGuide === 95 ? 95 - next.width : 5
    if (yGuide !== undefined) next.y = yGuide === 50 ? 50 - next.height / 2 : yGuide === 95 ? 95 - next.height : 5
    setGuides({ x: xGuide, y: yGuide })
    setLayout(drag.id, next)
  }
  const stopPointer = () => { dragRef.current = null; setGuides({}) }
  const duplicateItem = (item: CanvasItem) => {
    const layout = layoutOf(item)
    if ((item.type === 'image' && item.image) || (item.type === 'background' && page.imageUrl)) {
      const copy = item.image ? { ...item.image, id: crypto.randomUUID() } : { id: crypto.randomUUID(), url: page.imageUrl!, alt: 'Magazine image' }
      onChange({ ...page, canvasImages: [...images, copy], layout: { ...page.layout, [copy.id]: { ...layout, x: Math.min(100 - layout.width, layout.x + 4), y: Math.min(100 - layout.height, layout.y + 4), z: layout.z + 1 } } })
    } else if (item.type === 'title' || item.type === 'content' || item.type === 'text') {
      const copy = { id: crypto.randomUUID(), text: item.type === 'title' ? page.title : item.type === 'content' ? page.content : item.text?.text ?? '' }
      onChange({ ...page, canvasTexts: [...texts, copy], layout: { ...page.layout, [copy.id]: { ...layout, x: Math.min(100 - layout.width, layout.x + 4), y: Math.min(100 - layout.height, layout.y + 4), z: layout.z + 1 } } })
    } else if (item.type === 'block' && item.block) {
      const copy = { ...item.block, id: crypto.randomUUID() } as MagazineBlock
      onChange({ ...page, blocks: [...blocks, copy], layout: { ...page.layout, [copy.id]: { ...layout, x: Math.min(100 - layout.width, layout.x + 4), y: Math.min(100 - layout.height, layout.y + 4), z: layout.z + 1 } } })
    }
  }
  const changeLayer = (item: CanvasItem, amount: number) => setLayout(item.id, { ...layoutOf(item), z: Math.max(1, layoutOf(item).z + amount) })
  const reset = () => onChange({ ...page, layout: undefined })
  const itemStyle = (item: CanvasItem): CSSProperties => {
    const layout = layoutOf(item)
    return { left: `${layout.x}%`, top: `${layout.y}%`, width: `${layout.width}%`, height: `${layout.height}%`, zIndex: layout.z }
  }

  return <article ref={pageRef} tabIndex={0} className={`magazine-page magazine-template-${page.template ?? 'feature'} magazine-canvas-page`} onPointerMove={movePointer} onPointerUp={stopPointer} onPointerCancel={stopPointer} onPointerDown={event => { if (!(event.target as HTMLElement).closest('.magazine-canvas-item, .magazine-canvas-toolbar')) setSelected(null) }} onKeyDown={event => { if (event.key === 'Escape') setSelected(null) }}>
    <div className="magazine-canvas-toolbar" aria-label="Page canvas actions"><span>PAGE {String(index + 1).padStart(2, '0')} / {total}</span><button type="button" onClick={() => onAddImage()}><ImagePlus/> Add image</button><button type="button" onClick={reset}><RotateCcw/> Reset layout</button></div>
    {guides.x !== undefined && <span className="magazine-canvas-guide magazine-canvas-guide-x" style={{ left: `${guides.x}%` }} aria-hidden="true"/>}
    {guides.y !== undefined && <span className="magazine-canvas-guide magazine-canvas-guide-y" style={{ top: `${guides.y}%` }} aria-hidden="true"/>}
    {items.map(item => {
      const active = selected === item.id
      const layout = layoutOf(item)
      const toolbarBelow = layout.y < 11
      return <section key={item.id} className={`magazine-canvas-item ${active ? 'is-selected' : ''} ${item.type === 'background' ? 'is-background' : ''}`} style={itemStyle(item)} onClick={() => setSelected(item.id)} onPointerDown={event => { if (!(event.target as HTMLElement).closest('textarea,button,a,input,select')) startPointer(event, item, 'move') }}>
        <button type="button" className="magazine-canvas-drag" aria-label={`Move ${item.type}`} onPointerDown={event => startPointer(event, item, 'move')}>Move</button>
        {active && <div className={`magazine-canvas-actions ${toolbarBelow ? 'toolbar-below' : 'toolbar-above'}`} onPointerDown={event => event.stopPropagation()}><button type="button" aria-label="Bring forward" title="Bring forward" onMouseDown={event => event.preventDefault()} onClick={() => changeLayer(item, 1)}><ArrowUp/></button><button type="button" aria-label="Send backward" title="Send backward" onMouseDown={event => event.preventDefault()} onClick={() => changeLayer(item, -1)}><ArrowDown/></button><button type="button" aria-label="Duplicate item" title="Duplicate" onMouseDown={event => event.preventDefault()} onClick={() => duplicateItem(item)}><Copy/></button>{item.type === 'image' && <><button type="button" onMouseDown={event => event.preventDefault()} onClick={() => setLayout(item.id, { x: 0, y: 0, width: 100, height: 100, z: 0 })}>Full page</button><button type="button" onMouseDown={event => event.preventDefault()} onClick={() => onAddImage(item.id)}>Replace</button><select aria-label="Image corner radius" value={item.image?.radius ?? 'sharp'} onChange={event => updateImage(item.id, { radius: event.target.value as MagazineCanvasImage['radius'] })}><option value="sharp">Sharp</option><option value="rounded">Rounded</option><option value="circle">Circle</option></select></>}<button type="button" aria-label="Delete item" title="Delete" onMouseDown={event => event.preventDefault()} onClick={() => removeItem(item)}><Trash2/></button></div>}
        {item.type === 'title' && <CanvasText className="magazine-canvas-title" value={page.title} onChange={value => updateText('title', value)} placeholder="Page title"/>}
        {item.type === 'content' && <CanvasText value={page.content} onChange={value => updateText('content', value)} placeholder="Story / captions"/>}
        {item.type === 'text' && item.text && <CanvasText value={item.text.text} onChange={value => onChange({ ...page, canvasTexts: texts.map(text => text.id === item.id ? { ...text, text: value } : text) })} placeholder="Text block"/>}
        {item.type === 'background' && <><Image src={page.imageUrl!} alt="Page artwork" fill unoptimized sizes="100vw"/><button type="button" className="magazine-canvas-background-action" onPointerDown={event => event.stopPropagation()} onClick={() => onAddImage('background')}>Replace background</button></>}
        {item.type === 'image' && item.image && <div className={`magazine-canvas-image-frame radius-${item.image.radius ?? 'sharp'}`}><Image src={item.image.url} alt={item.image.alt || 'Magazine image'} fill unoptimized sizes="40vw"/></div>}
        {item.type === 'block' && item.block?.type === 'quote' && <div className="magazine-canvas-rich"><CanvasText value={item.block.quote} onChange={value => updateBlock({ ...item.block as Extract<MagazineBlock, {type:'quote'}>, quote: value })} placeholder="Add a pull quote"/><input aria-label="Quote attribution" placeholder="Attribution" value={item.block.attribution} onChange={event => updateBlock({ ...item.block as Extract<MagazineBlock, {type:'quote'}>, attribution: event.target.value })}/></div>}
        {item.type === 'block' && item.block?.type === 'product' && <div className="magazine-canvas-rich"><strong>THE EDIT</strong><input aria-label="Product name" placeholder="Featured piece" value={item.block.name} onChange={event => updateBlock({ ...item.block as Extract<MagazineBlock, {type:'product'}>, name: event.target.value })}/><input aria-label="Product price" placeholder="$48" value={item.block.price} onChange={event => updateBlock({ ...item.block as Extract<MagazineBlock, {type:'product'}>, price: event.target.value })}/>{item.block.imageUrl && <img src={item.block.imageUrl} alt={item.block.name || 'Product'}/>}</div>}
        {item.type === 'block' && item.block?.type === 'logos' && <div className="magazine-canvas-rich"><input aria-label="Partner names" value={item.block.brands.join(', ')} placeholder="Brand names, separated by commas" onChange={event => updateBlock({ ...item.block as Extract<MagazineBlock, {type:'logos'}>, brands: event.target.value.split(',').map(value => value.trim()).filter(Boolean).slice(0, 12) })}/></div>}
        {item.type === 'block' && item.block?.type === 'video' && <div className="magazine-canvas-rich"><span>{item.block.provider.toUpperCase()} VIDEO</span><button type="button" onClick={() => onDeleteBlock(item.id)}>Remove video</button></div>}
        {active && ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'].map(anchor => <button key={anchor} type="button" aria-label={`Resize item ${anchor}`} className={`magazine-canvas-resize handle-${anchor}`} onPointerDown={event => startPointer(event, item, 'resize', anchor)} onPointerMove={movePointer} onPointerUp={stopPointer}/>)}
      </section>
    })}
    <span className="magazine-canvas-page-number">{String(index + 1).padStart(2, '0')}</span>
  </article>
}
