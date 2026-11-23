import { createHmac } from 'node:crypto'
import { dbQuery } from '@/lib/db'

const WINDOW_LIMIT = 5

function fingerprint(value: string) {
  const secret = process.env.VIBEDECK_AUTH_SECRET
  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new Error('VIBEDECK_AUTH_SECRET must contain at least 32 bytes.')
  }
  return createHmac('sha256', secret).update(value).digest('hex')
}

export function clientAddress(request: Request) {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  return forwarded || request.headers.get('x-real-ip') || 'unknown'
}

async function bucketIsBlocked(bucket: string) {
  const result = await dbQuery<{ blocked: boolean }>(
    `select coalesce(blocked_until > now(), false)
       or (attempts > $2 and window_started_at > now() - interval '15 minutes') as blocked
     from public.vibedeck_auth_rate_limits where bucket_key = $1`,
    [fingerprint(bucket), WINDOW_LIMIT],
  )
  return result.rows[0]?.blocked ?? false
}

export async function isAuthRateLimited(request: Request, action: 'signup' | 'login' | 'inquiry', email: string) {
  const buckets = [`${action}:ip:${clientAddress(request)}`]
  if (email) buckets.push(`${action}:email:${email}`)
  const results = await Promise.all(buckets.map(bucketIsBlocked))
  return results.some(Boolean)
}

export async function recordAuthAttempt(request: Request, action: 'signup' | 'login' | 'inquiry', email: string) {
  const buckets = [`${action}:ip:${clientAddress(request)}`]
  if (email) buckets.push(`${action}:email:${email}`)

  await dbQuery("delete from public.vibedeck_auth_rate_limits where window_started_at < now() - interval '1 day'")
  await Promise.all(buckets.map((bucket) =>
    dbQuery(
      `insert into public.vibedeck_auth_rate_limits (bucket_key, attempts, window_started_at, blocked_until)
       values ($1, 1, now(), null)
       on conflict (bucket_key) do update set
         attempts = case
           when vibedeck_auth_rate_limits.window_started_at <= now() - interval '15 minutes' then 1
           else vibedeck_auth_rate_limits.attempts + 1
         end,
         window_started_at = case
           when vibedeck_auth_rate_limits.window_started_at <= now() - interval '15 minutes' then now()
           else vibedeck_auth_rate_limits.window_started_at
         end,
         blocked_until = case
           when vibedeck_auth_rate_limits.window_started_at <= now() - interval '15 minutes' then null
           when vibedeck_auth_rate_limits.attempts >= $2 then now() + interval '15 minutes'
           else vibedeck_auth_rate_limits.blocked_until
         end`,
      [fingerprint(bucket), WINDOW_LIMIT],
    ),
  ))
}

export async function clearAuthAttempts(request: Request, action: 'signup' | 'login' | 'inquiry', email: string) {
  const buckets = [`${action}:ip:${clientAddress(request)}`]
  if (email) buckets.push(`${action}:email:${email}`)
  await dbQuery('delete from public.vibedeck_auth_rate_limits where bucket_key = any($1::text[])', [buckets.map(fingerprint)])
}
