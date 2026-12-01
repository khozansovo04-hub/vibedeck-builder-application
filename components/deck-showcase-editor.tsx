'use client'

import { useId, useState } from 'react'

export type FeaturedContentItem = { title: string; platform: string; views: string; coverUrl: string; url: string }

export default function DeckShowcaseEditor({ brands, featured, onBrandsChange, onFeaturedChange, onChooseCover }: {
  brands: string[]
  featured: FeaturedContentItem[]
  onBrandsChange: (brands: string[]) => void
  onFeaturedChange: (items: FeaturedContentItem[]) => void
  onChooseCover: (index: number) => void
}) {
  const id = useId()
  const [brandInput, setBrandInput] = useState(brands.join(', '))
  const updateFeatured = (index: number, key: keyof FeaturedContentItem, value: string) => {
    const next = [...featured]
    next[index] = { ...next[index], [key]: value }
    onFeaturedChange(next)
  }
  return <section className="editor-group" aria-labelledby={`${id}-title`}>
    <div className="editor-group-head"><h2 id={`${id}-title`}>05 — PROOF & PARTNERS</h2><span>YOUR BEST WORK, BEAUTIFULLY SHOWN</span></div>
    <div className="editor-field"><label htmlFor={`${id}-brands`}>Worked with · separate brand names with commas</label><input id={`${id}-brands`} value={brandInput} maxLength={600} placeholder="Add brands you have actually worked with" onChange={(event) => {const value=event.target.value;setBrandInput(value);onBrandsChange([...new Set(value.split(',').map((brand) => brand.trim()).filter(Boolean))].slice(0, 12))}}/></div>
    <p className="showcase-hint">Add up to three standout videos. Cover images use a public image URL.</p>
    {featured.map((item, index) => <fieldset className="featured-editor-card" key={index}><legend>Featured content {index + 1}</legend>
      <label>Title<input value={item.title} maxLength={100} placeholder="A campaign or video title" onChange={(event) => updateFeatured(index, 'title', event.target.value)}/></label>
      <div className="featured-editor-grid"><label>Platform<input value={item.platform} maxLength={30} placeholder="Instagram Reel" onChange={(event) => updateFeatured(index, 'platform', event.target.value)}/></label><label>Views<input value={item.views} maxLength={30} placeholder="128K views" onChange={(event) => updateFeatured(index, 'views', event.target.value)}/></label></div>
      <div className="featured-cover-picker"><span>Cover image</span><button type="button" onClick={() => onChooseCover(index)}>{item.coverUrl ? 'Replace cover image' : 'Choose cover image'}</button>{item.coverUrl && <img src={item.coverUrl} alt={`${item.title || `Featured content ${index + 1}`} cover`}/>}</div>
      <label>Video link<input type="url" value={item.url} maxLength={1000} placeholder="https://instagram.com/reel/…" onChange={(event) => updateFeatured(index, 'url', event.target.value)}/></label>
      <button className="featured-remove" type="button" onClick={() => onFeaturedChange(featured.filter((_, current) => current !== index))}>Remove this feature</button>
    </fieldset>)}
    {featured.length < 3 && <button className="button button-outline featured-add" type="button" onClick={() => onFeaturedChange([...featured, { title: '', platform: '', views: '', coverUrl: '', url: '' }])}>Add featured content</button>}
  </section>
}
