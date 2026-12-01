import { list, put } from '@vercel/blob'
import { NextResponse } from 'next/server'
import { getSessionUser, isSameOriginRequest } from '@/lib/auth/session'
import { withTransaction } from '@/lib/db'

export const runtime = 'nodejs'

const uploadLimit = (plan: string) => plan === 'agency' ? Infinity : plan === 'pro' ? 100 : 5

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: 'Request rejected.' }, { status: 403 })
  try {
    const user = await getSessionUser()
    if (!user) return NextResponse.json({ error: 'Sign in to upload custom photos.' }, { status: 401 })
    const form = await request.formData()
    const file = form.get('file')
    if (!(file instanceof File)) return NextResponse.json({ error: 'Choose a photo to upload.' }, { status: 400 })
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return NextResponse.json({ error: 'Use a JPG, PNG, or WebP image.' }, { status: 415 })
    if (file.size < 1 || file.size > 4 * 1024 * 1024) return NextResponse.json({ error: 'Compressed images must be smaller than 4 MB.' }, { status: 413 })
    const signature = Buffer.from(await file.slice(0, 12).arrayBuffer())
    const matchesMime = file.type === 'image/jpeg' ? signature[0] === 0xff && signature[1] === 0xd8 && signature[2] === 0xff
      : file.type === 'image/png' ? signature.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
        : signature.toString('ascii', 0, 4) === 'RIFF' && signature.toString('ascii', 8, 12) === 'WEBP'
    if (!matchesMime) return NextResponse.json({ error: 'The photo file does not match its image format.' }, { status: 415 })

    return await withTransaction(async client => {
      await client.query('select pg_advisory_xact_lock(hashtextextended($1, 0))', [`vibedeck-media:${user.id}`])
      const prefix = `vibedeck/${user.id}/media/`
      const current = await list({ prefix, limit: 200 })
      const limit = uploadLimit(user.plan)
      if (current.blobs.length >= limit) {
        const planName = user.plan === 'pro' ? 'Creator Pro includes up to 100 uploads.' : user.plan === 'agency' ? 'Agency uploads are unlimited.' : 'Free includes 5 custom uploads. Stock photos remain unlimited.'
        return NextResponse.json({ error: `You have reached your image upload limit. ${planName}`, reason: 'upload-limit', used: current.blobs.length, limit }, { status: 403 })
      }
      const blob = await put(`${prefix}${crypto.randomUUID()}.webp`, file, { access: 'public', addRandomSuffix: false, contentType: file.type, cacheControlMaxAge: 31536000 })
      return NextResponse.json({ url: blob.url, used: current.blobs.length + 1, limit: Number.isFinite(limit) ? limit : null }, { headers: { 'Cache-Control': 'no-store' } })
    })
  } catch {
    return NextResponse.json({ error: 'Photo upload is temporarily unavailable. Please try again.' }, { status: 503 })
  }
}
