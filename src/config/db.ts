import { Pool } from 'pg'
import { ENV } from './env'

// Strip channel_binding parameter — not supported by node-postgres
const cleanUrl = ENV.DATABASE_URL
  .replace('&channel_binding=require', '')
  .replace('?channel_binding=require&', '?')
  .replace('?channel_binding=require', '')

export const pool = new Pool({
  connectionString: cleanUrl,
  ssl: { rejectUnauthorized: false },
  max: 10,
  idleTimeoutMillis: 60000,
  connectionTimeoutMillis: 15000,
})

pool.on('error', (err: Error) => {
  console.error('[DB] Unexpected pool error:', err.message)
})

export const query = async (text: string, params?: any[]): Promise<any> => {
  const client = await pool.connect()
  try {
    return await client.query(text, params)
  } finally {
    client.release()
  }
}

export const testConnection = async (): Promise<void> => {
  const client = await pool.connect()
  await client.query('SELECT NOW()')
  client.release()
}

export default pool
