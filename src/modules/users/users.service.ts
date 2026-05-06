import bcrypt from 'bcryptjs'
import { query } from '../../config/db'
import { AppError } from '../../utils/AppError'

export const getAllUsers = async () => {
  const r = await query('SELECT id,first_name,last_name,email,phone,role,status,created_at FROM users ORDER BY created_at DESC')
  return r.rows
}

export const getUserById = async (id: number) => {
  const r = await query('SELECT id,first_name,last_name,email,phone,role,status,created_at FROM users WHERE id=$1', [id])
  if (!r.rows.length) throw new AppError('User not found', 404)
  return r.rows[0]
}

export const updateUser = async (id: number, data: { firstName?: string; lastName?: string; phone?: string }) => {
  const r = await query(
    `UPDATE users SET first_name=COALESCE($1,first_name), last_name=COALESCE($2,last_name),
     phone=COALESCE($3,phone), updated_at=NOW() WHERE id=$4
     RETURNING id,first_name,last_name,email,phone,role,status`,
    [data.firstName ?? null, data.lastName ?? null, data.phone ?? null, id]
  )
  if (!r.rows.length) throw new AppError('User not found', 404)
  return r.rows[0]
}

export const createStaff = async (data: { firstName: string; lastName: string; email: string; phone?: string; password: string; role: string }) => {
  const ex = await query('SELECT id FROM users WHERE email=$1', [data.email])
  if (ex.rows.length) throw new AppError('Email already registered', 409)
  const hash = await bcrypt.hash(data.password, 12)
  const r = await query(
    `INSERT INTO users (first_name,last_name,email,phone,password_hash,role,status)
     VALUES ($1,$2,$3,$4,$5,$6,'active') RETURNING id,first_name,last_name,email,role`,
    [data.firstName, data.lastName, data.email, data.phone ?? null, hash, data.role]
  )
  return r.rows[0]
}

export const toggleStatus = async (id: number) => {
  const r = await query(
    `UPDATE users SET status=CASE WHEN status='active' THEN 'inactive' ELSE 'active' END, updated_at=NOW()
     WHERE id=$1 RETURNING id,status`,
    [id]
  )
  if (!r.rows.length) throw new AppError('User not found', 404)
  return r.rows[0]
}

export const getEngineers = async () => {
  const r = await query(
    `SELECT u.id, u.first_name, u.last_name, u.email,
       COUNT(t.id) FILTER (WHERE t.status NOT IN ('closed')) AS active_tickets
     FROM users u LEFT JOIN tickets t ON t.engineer_id=u.id
     WHERE u.role='engineer' AND u.status='active'
     GROUP BY u.id ORDER BY active_tickets ASC`
  )
  return r.rows
}
