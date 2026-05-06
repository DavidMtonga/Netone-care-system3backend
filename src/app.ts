import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import compression from 'compression'
import morgan from 'morgan'
import path from 'path'
import { ENV } from './config/env'
import { errorHandler } from './middleware/errorHandler'
import { apiLimiter } from './middleware/rateLimiter'
import authRoutes         from './modules/auth/auth.routes'
import userRoutes         from './modules/users/users.routes'
import ticketRoutes       from './modules/tickets/tickets.routes'
import replyRoutes        from './modules/ticketReplies/replies.routes'
import assetRoutes        from './modules/assets/assets.routes'
import notifRoutes        from './modules/notifications/notifications.routes'
import announcementRoutes from './modules/announcements/announcements.routes'
import kbRoutes           from './modules/knowledgeBase/kb.routes'
import reportRoutes       from './modules/reports/reports.routes'
import aiRoutes from './modules/ai/ai.routes'

const app = express()

app.use(helmet())
app.use(cors({
  origin: [ENV.FRONTEND_URL, 'http://localhost:5173', 'http://localhost:3000', 'http://127.0.0.1:5173'],
  credentials: true,
  methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization'],
}))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))
app.use(compression() as any)
app.use(morgan(ENV.NODE_ENV === 'production' ? 'combined' : 'dev'))
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')))

app.get('/health', (_req, res) => res.json({ success: true, message: 'NetOne Care API running', time: new Date().toISOString() }))

app.use('/api', apiLimiter)
app.use('/api/auth',           authRoutes)
app.use('/api/users',          userRoutes)
app.use('/api/tickets',        ticketRoutes)
app.use('/api/replies',        replyRoutes)
app.use('/api/assets',         assetRoutes)
app.use('/api/notifications',  notifRoutes)
app.use('/api/announcements',  announcementRoutes)
app.use('/api/knowledge-base', kbRoutes)
app.use('/api/reports',        reportRoutes)
app.use('/api/ai', aiRoutes)
app.use((_req, res) => res.status(404).json({ success: false, message: 'Route not found' }))
app.use(errorHandler)

export default app
