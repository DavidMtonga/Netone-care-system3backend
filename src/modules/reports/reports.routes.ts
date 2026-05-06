import { query } from '../../config/db'
import { Request, Response } from 'express'
import { asyncHandler } from '../../utils/asyncHandler'
import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate'
import { authorize } from '../../middleware/authorize'
import ExcelJS from 'exceljs'

const getDashboard = async () => {
  const [open,pend,inp,res,avg,rat] = await Promise.all([
    query(`SELECT COUNT(*) FROM tickets WHERE status NOT IN ('closed')`),
    query(`SELECT COUNT(*) FROM tickets WHERE status='pending'`),
    query(`SELECT COUNT(*) FROM tickets WHERE status='inprogress'`),
    query(`SELECT COUNT(*) FROM tickets WHERE status='closed' AND DATE_TRUNC('month',closed_at)=DATE_TRUNC('month',NOW())`),
    query(`SELECT ROUND(AVG(EXTRACT(EPOCH FROM(closed_at-created_at))/3600),1) AS h FROM tickets WHERE status='closed' AND closed_at>NOW()-INTERVAL '30 days'`),
    query(`SELECT ROUND(AVG(rating),2) AS r FROM tickets WHERE rating IS NOT NULL`),
  ])
  return { openTickets:+open.rows[0].count, pendingVerification:+pend.rows[0].count, inProgress:+inp.rows[0].count, resolvedThisMonth:+res.rows[0].count, avgHours:avg.rows[0].h??0, avgRating:rat.rows[0].r??0 }
}

const getTopFaults = async () => (await query(`SELECT category, COUNT(*) AS count FROM tickets WHERE created_at>NOW()-INTERVAL '30 days' GROUP BY category ORDER BY count DESC LIMIT 10`)).rows
const getMonthly   = async () => (await query(`SELECT TO_CHAR(DATE_TRUNC('month',created_at),'Mon YYYY') AS month, COUNT(*) AS total FROM tickets WHERE created_at>NOW()-INTERVAL '12 months' GROUP BY DATE_TRUNC('month',created_at) ORDER BY 1`)).rows
const getEngineers = async () => (await query(`SELECT u.first_name||' '||u.last_name AS engineer, COUNT(t.id) AS assigned, COUNT(t.id) FILTER (WHERE t.status='closed') AS resolved, ROUND(AVG(EXTRACT(EPOCH FROM(t.closed_at-t.created_at))/3600) FILTER (WHERE t.status='closed'),1) AS avg_hours, ROUND(AVG(t.rating) FILTER (WHERE t.rating IS NOT NULL),2) AS avg_rating FROM users u LEFT JOIN tickets t ON t.engineer_id=u.id AND t.created_at>NOW()-INTERVAL '30 days' WHERE u.role='engineer' GROUP BY u.id ORDER BY resolved DESC`)).rows
const getDevices   = async () => (await query(`SELECT device_type, COUNT(*) AS count FROM tickets GROUP BY device_type ORDER BY count DESC`)).rows

const exportExcel = async (): Promise<any> => {
  const wb = new ExcelJS.Workbook()
  wb.creator = 'NetOne Care'

  // Sheet 1 – Summary
  const s1 = wb.addWorksheet('Summary')
  const stats = await getDashboard()
  s1.columns = [{ header:'Metric', key:'m', width:30 }, { header:'Value', key:'v', width:20 }]
  s1.addRows([
    { m:'Open Tickets', v:stats.openTickets }, { m:'Pending Verification', v:stats.pendingVerification },
    { m:'In Progress', v:stats.inProgress },   { m:'Resolved This Month', v:stats.resolvedThisMonth },
    { m:'Avg Resolution Hours', v:stats.avgHours }, { m:'Avg Customer Rating', v:stats.avgRating },
  ])
  s1.getRow(1).font = { bold:true }

  // Sheet 2 – Tickets
  const s2 = wb.addWorksheet('All Tickets')
  const tickets = await query(`SELECT t.ticket_id,t.created_at::date AS date,COALESCE(c.first_name||' '||c.last_name,'') AS client,t.device_model,t.serial_number,t.category,COALESCE(e.first_name||' '||e.last_name,'') AS engineer,t.status,t.warranty_status,ROUND(EXTRACT(EPOCH FROM(t.closed_at-t.created_at))/3600,1) AS hours,t.rating FROM tickets t LEFT JOIN users c ON t.client_id=c.id LEFT JOIN users e ON t.engineer_id=e.id ORDER BY t.created_at DESC`)
  s2.columns = [
    {header:'ID',key:'ticket_id',width:16},{header:'Date',key:'date',width:14},{header:'Client',key:'client',width:22},
    {header:'Device',key:'device_model',width:20},{header:'Serial',key:'serial_number',width:20},{header:'Problem',key:'category',width:20},
    {header:'Engineer',key:'engineer',width:22},{header:'Status',key:'status',width:16},{header:'Warranty',key:'warranty_status',width:14},
    {header:'Hours',key:'hours',width:10},{header:'Rating',key:'rating',width:10},
  ]
  s2.addRows(tickets.rows)
  s2.getRow(1).font = { bold:true }

  // Sheet 3 – Engineers
  const s3 = wb.addWorksheet('Engineer Performance')
  const engs = await getEngineers()
  s3.columns = [{header:'Engineer',key:'engineer',width:24},{header:'Assigned',key:'assigned',width:12},{header:'Resolved',key:'resolved',width:12},{header:'Avg Hours',key:'avg_hours',width:14},{header:'Avg Rating',key:'avg_rating',width:14}]
  s3.addRows(engs)
  s3.getRow(1).font = { bold:true }

  return wb.xlsx.writeBuffer()
}

const cDash  = asyncHandler(async (_req:Request,res:Response) => { res.json({success:true,data:await getDashboard()}) })
const cFaults= asyncHandler(async (_req:Request,res:Response) => { res.json({success:true,data:await getTopFaults()}) })
const cMonth = asyncHandler(async (_req:Request,res:Response) => { res.json({success:true,data:await getMonthly()}) })
const cEngs  = asyncHandler(async (_req:Request,res:Response) => { res.json({success:true,data:await getEngineers()}) })
const cDevs  = asyncHandler(async (_req:Request,res:Response) => { res.json({success:true,data:await getDevices()}) })
const cExport= asyncHandler(async (_req:Request,res:Response) => {
  const buf = await exportExcel()
  res.set({'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Content-Disposition':`attachment; filename="NetOne-Report-${new Date().toISOString().split('T')[0]}.xlsx"`})
  res.send(buf)
})

const r = Router()
r.use(authenticate, authorize('admin','superadmin'))
r.get('/dashboard',   cDash)
r.get('/top-faults',  cFaults)
r.get('/monthly',     cMonth)
r.get('/engineers',   cEngs)
r.get('/devices',     cDevs)
r.get('/export',      cExport)
export default r
