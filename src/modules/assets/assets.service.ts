import { query } from '../../config/db'
import { AppError } from '../../utils/AppError'
import { checkWarranty } from '../../utils/warrantyChecker'

export const getAll = async (filters: any) => {
  const conds: string[] = ['1=1']
  const p: any[] = []
  let i = 1
  if (filters.status) { conds.push(`a.status=$${i++}`); p.push(filters.status) }
  if (filters.type)   { conds.push(`a.device_type=$${i++}`); p.push(filters.type) }
  const r = await query(
    `SELECT a.*, COALESCE(u.first_name||' '||u.last_name,'') AS client_name, u.email AS client_email
     FROM assets a LEFT JOIN users u ON a.client_id=u.id WHERE ${conds.join(' AND ')} ORDER BY a.created_at DESC`,
    p
  )
  return r.rows.map((row: any) => ({ ...row, warrantyInfo: checkWarranty(row.warranty_expiry) }))
}

export const getBySerial = async (serial: string) => {
  const r = await query(
    `SELECT a.*, COALESCE(u.first_name||' '||u.last_name,'') AS client_name
     FROM assets a LEFT JOIN users u ON a.client_id=u.id WHERE a.serial_number=$1`,
    [serial]
  )
  if (!r.rows.length) throw new AppError('Asset not found', 404)
  return { ...r.rows[0], warrantyInfo: checkWarranty(r.rows[0].warranty_expiry) }
}

export const create = async (data: any) => {
  const ex = await query('SELECT id FROM assets WHERE serial_number=$1', [data.serialNumber])
  if (ex.rows.length) throw new AppError('Serial number already registered', 409)
  const ws = checkWarranty(data.warrantyExpiry).status
  const r = await query(
    `INSERT INTO assets (serial_number,device_type,device_model,client_id,purchase_date,warranty_expiry,status)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [data.serialNumber, data.deviceType, data.deviceModel, data.clientId ?? null, data.purchaseDate, data.warrantyExpiry, ws]
  )
  return r.rows[0]
}

export const getClientAssets = async (clientId: number) => {
  const r = await query('SELECT * FROM assets WHERE client_id=$1 ORDER BY created_at DESC', [clientId])
  return r.rows.map((row: any) => ({ ...row, warrantyInfo: checkWarranty(row.warranty_expiry) }))
}
