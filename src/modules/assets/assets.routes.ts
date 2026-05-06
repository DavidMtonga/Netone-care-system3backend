import { Request, Response } from 'express'
import { asyncHandler } from '../../utils/asyncHandler'
import * as S from './assets.service'
import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate'
import { authorize } from '../../middleware/authorize'

const getAll   = asyncHandler(async (req: Request, res: Response) => { res.json({ success: true, data: await S.getAll(req.query) }) })
const getSerial= asyncHandler(async (req: Request, res: Response) => { res.json({ success: true, data: await S.getBySerial(req.params.serial) }) })
const create   = asyncHandler(async (req: Request, res: Response) => { res.status(201).json({ success: true, data: await S.create(req.body) }) })
const getMine  = asyncHandler(async (req: Request, res: Response) => { res.json({ success: true, data: await S.getClientAssets(req.user!.userId) }) })

const r = Router()
r.use(authenticate)
r.get ('/',         authorize('admin','superadmin','sales'), getAll)
r.get ('/my',       getMine)
r.post('/',         authorize('admin','superadmin'), create)
r.get ('/:serial',  getSerial)
export default r
