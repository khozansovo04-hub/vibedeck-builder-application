import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get('query')?.trim().slice(0, 100)
  if (!query || !process.env.UNSPLASH_ACCESS_KEY) return NextResponse.json({ photos: [] }, { headers: { 'Cache-Control': 'no-store' } })
  try {
    const response = await fetch(`https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=24&orientation=portrait`, {
      headers: { Authorization: `Client-ID ${process.env.UNSPLASH_ACCESS_KEY}` },
      next: { revalidate: 3600 },
    })
    if (!response.ok) return NextResponse.json({ photos: [] }, { headers: { 'Cache-Control': 'no-store' } })
    const result = await response.json() as { results?: { id: string; alt_description?: string | null; urls?: { regular?: string; small?: string }; user?: { name?: string; links?: { html?: string } } }[] }
    return NextResponse.json({ photos: (result.results ?? []).map(photo => ({ id: photo.id, alt: photo.alt_description ?? 'Editorial stock photo', thumb: photo.urls?.small ?? '', url: photo.urls?.regular ?? '', credit: photo.user?.name ?? '', creditUrl: photo.user?.links?.html ?? '' })).filter(photo => photo.url) }, { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } })
  } catch {
    return NextResponse.json({ photos: [] }, { headers: { 'Cache-Control': 'no-store' } })
  }
}
