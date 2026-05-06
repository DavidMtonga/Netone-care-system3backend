import fs from 'fs'
import path from 'path'
import pool from '../config/db'

const migrate = async () => {
  const client = await pool.connect()
  try {
    console.log('🔄  Running migrations...')
    const sql = fs.readFileSync(path.join(__dirname, 'migrations', 'schema.sql'), 'utf8')
    await client.query(sql)
    console.log('✅  Schema ready')
  } catch (err: any) {
    console.error('❌  Migration failed:', err.message)
    process.exit(1)
  } finally {
    client.release()
    await pool.end()
  }
}
migrate()
