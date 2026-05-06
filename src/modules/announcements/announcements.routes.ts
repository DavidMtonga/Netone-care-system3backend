import { query } from '../../config/db'
import { AppError } from '../../utils/AppError'
import { Request, Response } from 'express'
import { asyncHandler } from '../../utils/asyncHandler'
import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate'
import { authorize } from '../../middleware/authorize'

const getAll = async (activeOnly = true) =>
  (await query(`SELECT * FROM announcements ${activeOnly ? 'WHERE is_archived=false' : ''} ORDER BY created_at DESC`)).rows

const create = async (data: any, authorId: number) =>
  (await query('INSERT INTO announcements (tag,title,body,publish_date,author_id) VALUES ($1,$2,$3,$4,$5) RETURNING *',
    [data.tag, data.title, data.body, data.publishDate ?? new Date().toISOString().split('T')[0], authorId])).rows[0]

const archive = async (id: number) => {
  const r = await query('UPDATE announcements SET is_archived=true WHERE id=$1 RETURNING id', [id])
  if (!r.rows.length) throw new AppError('Not found', 404)
  return r.rows[0]
}

const update = async (id: number, data: any) => {
  const r = await query(
    `UPDATE announcements SET tag=COALESCE($1,tag),title=COALESCE($2,title),body=COALESCE($3,body),updated_at=NOW() WHERE id=$4 RETURNING *`,
    [data.tag ?? null, data.title ?? null, data.body ?? null, id]
  )
  if (!r.rows.length) throw new AppError('Not found', 404)
  return r.rows[0]
}

const cGetAll  = asyncHandler(async (req: Request, res: Response) => { res.json({ success: true, data: await getAll(req.query.all !== 'true') }) })
const cCreate  = asyncHandler(async (req: Request, res: Response) => { res.status(201).json({ success: true, data: await create(req.body, req.user!.userId) }) })
const cArchive = asyncHandler(async (req: Request, res: Response) => { await archive(+req.params.id); res.json({ success: true }) })
const cUpdate  = asyncHandler(async (req: Request, res: Response) => { res.json({ success: true, data: await update(+req.params.id, req.body) }) })

const r = Router()
r.get('/', cGetAll)
r.use(authenticate)
r.post('/',              authorize('admin','superadmin'), cCreate)
r.patch('/:id',          authorize('admin','superadmin'), cUpdate)
r.patch('/:id/archive',  authorize('admin','superadmin'), cArchive)
export default r
