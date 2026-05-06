import { Router } from 'express'
import * as C from './auth.controller'
import { authenticate } from '../../middleware/authenticate'
import { authLimiter } from '../../middleware/rateLimiter'

const router = Router()
router.post('/register',        authLimiter, C.initiateRegister)
router.post('/verify-otp',      authLimiter, C.verifyOtp)
router.post('/login',           authLimiter, C.login)
router.post('/forgot-password', authLimiter, C.forgotPassword)
router.post('/reset-password',  authLimiter, C.resetPassword)
router.get ('/me',              authenticate, C.getMe)

// TEMP DEBUG ROUTE — remove after fixing login
router.get('/debug/:email', async (req, res) => {
  try {
    const db = require('../../config/db')
    const bcrypt = require('bcryptjs')
    const r = await db.query('SELECT id, email, role, status, password_hash FROM users WHERE email=$1', [req.params.email])
    if (!r.rows.length) {
      res.json({ error: 'User not found', email: req.params.email }); return
    }
    const user = r.rows[0]
    const hash = user.password_hash
    const [t1, t2, t3, t4] = await Promise.all([
      bcrypt.compare('Admin@2024!',  hash),
      bcrypt.compare('password123',  hash),
      bcrypt.compare('admin',        hash),
      bcrypt.compare('netone',       hash),
    ])
    const freshHash = await bcrypt.hash('Admin@2024!', 10)
    res.json({
      email:            user.email,
      role:             user.role,
      status:           user.status,
      hash_prefix:      hash?.slice(0, 7),
      hash_length:      hash?.length,
      test_Admin2024:   t1,
      test_password123: t2,
      test_admin:       t3,
      test_netone:      t4,
      fresh_hash_of_Admin2024: freshHash,
      action: t1 ? 'Login should work — check frontend' : 'Run the UPDATE SQL below with fresh_hash_of_Admin2024',
      sql_to_fix: `UPDATE users SET password_hash = '${freshHash}' WHERE email = '${user.email}';`,
    })
  } catch (err: any) {
    res.status(500).json({ error: err.message })
  }
})

export default router