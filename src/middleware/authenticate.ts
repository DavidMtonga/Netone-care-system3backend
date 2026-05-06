import { Request, Response, NextFunction } from 'express'
import { verifyToken } from '../config/jwt'
import { AppError } from '../utils/AppError'

export const authenticate = (req: Request, _res: Response, next: NextFunction): void => {
  try {
    const h = req.headers.authorization
    if (!h || !h.startsWith('Bearer ')) throw new AppError('No token', 401)
    req.user = verifyToken(h.split(' ')[1])
    next()
  } catch {
    next(new AppError('Invalid or expired token', 401))
  }
}
