import { query } from '../../config/db'
import { AppError } from '../../utils/AppError'
import { Request, Response } from 'express'
import { asyncHandler } from '../../utils/asyncHandler'
import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate'
import { authorize } from '../../middleware/authorize'

const getAll = async (deviceType?: string, category?: string) => {
  const conds = ['1=1']; const p: any[] = []; let i = 1
  if (deviceType) { conds.push(`device_type=$${i++}`); p.push(deviceType) }
  if (category)   { conds.push(`category=$${i++}`);    p.push(category) }
  return (await query(`SELECT * FROM knowledge_base WHERE ${conds.join(' AND ')} ORDER BY created_at DESC`, p)).rows
}
const getOne  = async (id: number) => { const r = await query('SELECT * FROM knowledge_base WHERE id=$1',[id]); if(!r.rows.length) throw new AppError('Not found',404); return r.rows[0] }
const create  = async (d: any) => (await query('INSERT INTO knowledge_base (title,device_type,category,steps) VALUES ($1,$2,$3,$4) RETURNING *',[d.title,d.deviceType,d.category,JSON.stringify(d.steps)])).rows[0]
const update  = async (id: number, d: any) => { const r = await query(`UPDATE knowledge_base SET title=COALESCE($1,title),steps=COALESCE($2,steps),updated_at=NOW() WHERE id=$3 RETURNING *`,[d.title??null,d.steps?JSON.stringify(d.steps):null,id]); if(!r.rows.length) throw new AppError('Not found',404); return r.rows[0] }
const remove  = async (id: number) => query('DELETE FROM knowledge_base WHERE id=$1',[id])

const cGetAll = asyncHandler(async (req:Request,res:Response) => { res.json({success:true,data:await getAll(req.query.deviceType as string,req.query.category as string)}) })
const cGetOne = asyncHandler(async (req:Request,res:Response) => { res.json({success:true,data:await getOne(+req.params.id)}) })
const cCreate = asyncHandler(async (req:Request,res:Response) => { res.status(201).json({success:true,data:await create(req.body)}) })
const cUpdate = asyncHandler(async (req:Request,res:Response) => { res.json({success:true,data:await update(+req.params.id,req.body)}) })
const cRemove = asyncHandler(async (req:Request,res:Response) => { await remove(+req.params.id); res.json({success:true}) })

const r = Router()
r.get ('/',       cGetAll)
r.get ('/:id',    cGetOne)
r.use(authenticate)
r.post('/',       authorize('admin','superadmin'), cCreate)
r.patch('/:id',   authorize('admin','superadmin'), cUpdate)
r.delete('/:id',  authorize('admin','superadmin'), cRemove)
export default r
