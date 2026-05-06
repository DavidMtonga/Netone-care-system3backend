import { Request, Response, NextFunction } from 'express'
import { AppError } from '../utils/AppError'
export const authorize = (...roles: string[]) => (req: Request, _res: Response, next: NextFunction): void => {
  if (!req.user) { next(new AppError('Not authenticated', 401)); return }
  if (!roles.includes(req.user.role)) { next(new AppError('Permission denied', 403)); return }
  next()
}
