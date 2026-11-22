import { Pool, type PoolClient, type QueryResultRow } from 'pg'

let pool: Pool | undefined

export function getPool() {
  if (pool) return pool

  const connectionString = process.env.POSTGRES_URL ?? process.env.POSTGRES_PRISMA_URL
  if (!connectionString) throw new Error('A PostgreSQL connection string is required.')

  pool = new Pool({
    connectionString,
    max: 4,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 5_000,
  })

  return pool
}

export async function dbQuery<Row extends QueryResultRow = QueryResultRow>(text: string, values: unknown[] = []) {
  return getPool().query<Row>(text, values)
}

export async function ensureVibedeckUsersTable() {
  await dbQuery(`CREATE TABLE IF NOT EXISTS public.vibedeck_users (
    id uuid primary key default gen_random_uuid(),
    email text unique not null,
    password_hash text not null,
    plan text default 'free',
    created_at timestamptz default now()
  )`)
}

export async function withTransaction<T>(run: (client: PoolClient) => Promise<T>) {
  const client = await getPool().connect()
  try {
    await client.query('begin')
    const result = await run(client)
    await client.query('commit')
    return result
  } catch (error) {
    await client.query('rollback')
    throw error
  } finally {
    client.release()
  }
}
