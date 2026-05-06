import { Router } from 'express'
import { chatWithAI } from './ai.controller'
import { authenticate } from '../../middleware/authenticate'

const router = Router()

router.post('/chat', authenticate, chatWithAI)

export default router