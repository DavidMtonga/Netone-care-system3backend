import bcrypt from 'bcryptjs'
import crypto from 'crypto'
import { query } from '../../config/db'
import { signToken } from '../../config/jwt'
import { AppError } from '../../utils/AppError'
import { sendEmail, emailHtml } from '../../emails/emailService'
import { ENV } from '../../config/env'

const generateOtp = () => String(Math.floor(100000 + Math.random() * 900000))

export const initiateRegister = async (data: {
  firstName: string; lastName: string; email: string; phone?: string; password: string
}) => {
  const existing = await query('SELECT id, status FROM users WHERE email=$1', [data.email])
  if (existing.rows.length > 0 && existing.rows[0].status !== 'pending_verification') {
    throw new AppError('Email already registered', 409)
  }

  const hash = await bcrypt.hash(data.password, 12)
  const otp = generateOtp()
  const otpExpiry = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes

  if (existing.rows.length > 0) {
    await query(
      `UPDATE users SET first_name=$1, last_name=$2, phone=$3, password_hash=$4,
       otp_code=$5, otp_expires=$6, updated_at=NOW() WHERE email=$7`,
      [data.firstName, data.lastName, data.phone ?? null, hash, otp, otpExpiry, data.email]
    )
  } else {
    await query(
      `INSERT INTO users (first_name, last_name, email, phone, password_hash, role, status, otp_code, otp_expires)
       VALUES ($1,$2,$3,$4,$5,'client','pending_verification',$6,$7)`,
      [data.firstName, data.lastName, data.email, data.phone ?? null, hash, otp, otpExpiry]
    )
  }

  await sendEmail(data.email, 'Verify your NetOne Care account', emailHtml.otp(data.firstName, otp))
  console.log(`[OTP] Code for ${data.email}: ${otp}`)
  return { message: 'Verification code sent to your email', email: data.email }
}

export const verifyOtp = async (email: string, otp: string) => {
  const result = await query(
    `SELECT * FROM users WHERE email=$1 AND otp_code=$2 AND otp_expires > NOW()`,
    [email, otp]
  )
  if (result.rows.length === 0) throw new AppError('Invalid or expired verification code', 400)

  const user = result.rows[0]
  await query(
    `UPDATE users SET status='active', otp_code=NULL, otp_expires=NULL WHERE id=$1`,
    [user.id]
  )

  await sendEmail(user.email, 'Welcome to NetOne Care!', emailHtml.welcome(user.first_name))

  const token = signToken({ userId: user.id, email: user.email, role: user.role })
  const { password_hash, otp_code, otp_expires, reset_token, reset_token_expires, ...safeUser } = user
  return { user: { ...safeUser, status: 'active' }, token }
}

export const loginUser = async (email: string, password: string) => {
  const result = await query(
    'SELECT id, first_name, last_name, email, phone, role, password_hash, status FROM users WHERE email=$1',
    [email]
  )
  if (result.rows.length === 0) throw new AppError('Invalid email or password', 401)

  const user = result.rows[0]
  if (user.status === 'inactive') throw new AppError('Account deactivated. Contact support.', 403)
  if (user.status === 'pending_verification') throw new AppError('Please verify your email first', 403)

  const valid = await bcrypt.compare(password, user.password_hash)
  if (!valid) throw new AppError('Invalid email or password', 401)

  const token = signToken({ userId: user.id, email: user.email, role: user.role })
  const { password_hash, ...safeUser } = user
  return { user: safeUser, token }
}

export const requestPasswordReset = async (email: string) => {
  const result = await query('SELECT id, first_name, email FROM users WHERE email=$1', [email])
  if (result.rows.length === 0) return
  const user = result.rows[0]
  const token = crypto.randomBytes(32).toString('hex')
  const expires = new Date(Date.now() + 60 * 60 * 1000)
  await query('UPDATE users SET reset_token=$1, reset_token_expires=$2 WHERE id=$3', [token, expires, user.id])
  const link = `${ENV.FRONTEND_URL}/reset-password?token=${token}`
  await sendEmail(email, 'Reset your NetOne Care password', emailHtml.passwordReset(user.first_name, link))
}

export const resetPassword = async (token: string, newPassword: string) => {
  const result = await query(
    'SELECT id FROM users WHERE reset_token=$1 AND reset_token_expires > NOW()', [token]
  )
  if (result.rows.length === 0) throw new AppError('Invalid or expired reset token', 400)
  const hash = await bcrypt.hash(newPassword, 12)
  await query('UPDATE users SET password_hash=$1, reset_token=NULL, reset_token_expires=NULL WHERE id=$2', [hash, result.rows[0].id])
}

export const getMe = async (userId: number) => {
  const result = await query(
    'SELECT id, first_name, last_name, email, phone, role, status, created_at FROM users WHERE id=$1', [userId]
  )
  if (result.rows.length === 0) throw new AppError('User not found', 404)
  return result.rows[0]
}
