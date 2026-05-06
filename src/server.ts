import app from './app'
import { ENV } from './config/env'
import { testConnection } from './config/db'

const start = async () => {
  try {
    await testConnection()
    console.log('✅  PostgreSQL connected (NeonDB)')
  } catch (err: any) {
    console.error('❌  DB connection failed:', err.message)
    console.error('    Check DATABASE_URL in .env — remove &channel_binding=require if present')
    process.exit(1)
  }

  app.listen(ENV.PORT, () => {
    console.log(`🚀  NetOne Care API → http://localhost:${ENV.PORT}`)
    console.log(`    Frontend:          ${ENV.FRONTEND_URL}`)
    console.log(`    Environment:       ${ENV.NODE_ENV}`)
  })
}

start()
