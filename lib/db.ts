import { Pool, type PoolClient, type QueryResultRow } from 'pg'

let pool: Pool | undefined

export function getPool() {
  if (pool) return pool

  const connectionString = process.env.POSTGRES_URL ?? process.env.POSTGRES_PRISMA_URL
  if (!connectionString) throw new Error('A PostgreSQL connection string is required.')

  const databaseUrl = new URL(connectionString)
  databaseUrl.searchParams.delete('sslmode')

  pool = new Pool({
    connectionString: databaseUrl.toString(),
    ssl: { rejectUnauthorized: false },
    max: 4,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 5_000,
  })

  return pool
}

export async function dbQuery<Row extends QueryResultRow = QueryResultRow>(text: string, values: unknown[] = []) {
  return getPool().query<Row>(text, values)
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
