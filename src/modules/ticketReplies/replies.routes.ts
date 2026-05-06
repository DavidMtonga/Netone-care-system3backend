import { Request, Response } from 'express'
import { asyncHandler } from '../../utils/asyncHandler'
import * as S from './replies.service'
import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate'

export const add = asyncHandler(async (req: Request, res: Response) => {
  const data = await S.addReply(+req.params.ticketId, req.user!.userId, req.user!.role, req.body.message, req.body.isInternal ?? false)
  res.status(201).json({ success: true, data })
})
export const get = asyncHandler(async (req: Request, res: Response) => {
  const data = await S.getReplies(+req.params.ticketId, req.user!.role)
  res.json({ success: true, data })
})

const r = Router()
r.use(authenticate)
r.get ('/:ticketId/replies', get)
r.post('/:ticketId/replies', add)
export default r
