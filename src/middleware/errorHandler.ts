import { Request, Response, NextFunction } from 'express'
import { AppError } from '../utils/AppError'
import { ENV } from '../config/env'
export const errorHandler = (err: any, _req: Request, res: Response, _next: NextFunction): void => {
  console.error('[ERROR]', err.message)
  if (err instanceof AppError) { res.status(err.statusCode).json({ success: false, message: err.message }); return }
  if (err.code === '23505') { res.status(409).json({ success: false, message: 'Record already exists' }); return }
  if (err.code === '23503') { res.status(400).json({ success: false, message: 'Referenced record not found' }); return }
  res.status(500).json({ success: false, message: 'Internal server error', ...(ENV.NODE_ENV === 'development' && { error: err.message }) })
}
