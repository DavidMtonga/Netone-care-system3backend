import { query } from '../../config/db'
import { Request, Response } from 'express'
import { asyncHandler } from '../../utils/asyncHandler'
import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate'

const getAll    = async (userId: number) => (await query('SELECT * FROM notifications WHERE user_id=$1 ORDER BY created_at DESC LIMIT 50', [userId])).rows
const markAll   = async (userId: number) => query('UPDATE notifications SET is_read=true WHERE user_id=$1', [userId])
const markOne   = async (id: number, userId: number) => query('UPDATE notifications SET is_read=true WHERE id=$1 AND user_id=$2', [id, userId])
const unread    = async (userId: number) => +(await query('SELECT COUNT(*) FROM notifications WHERE user_id=$1 AND is_read=false', [userId])).rows[0].count

const cGetAll    = asyncHandler(async (req: Request, res: Response) => { res.json({ success: true, data: await getAll(req.user!.userId) }) })
const cMarkAll   = asyncHandler(async (req: Request, res: Response) => { await markAll(req.user!.userId); res.json({ success: true }) })
const cMarkOne   = asyncHandler(async (req: Request, res: Response) => { await markOne(+req.params.id, req.user!.userId); res.json({ success: true }) })
const cUnread    = asyncHandler(async (req: Request, res: Response) => { res.json({ success: true, data: { count: await unread(req.user!.userId) } }) })

const r = Router()
r.use(authenticate)
r.get ('/',              cGetAll)
r.get ('/unread',        cUnread)
r.patch('/read-all',     cMarkAll)
r.patch('/:id/read',     cMarkOne)
export default r
