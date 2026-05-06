import jwt from 'jsonwebtoken'
import { ENV } from './env'

export interface JwtPayload {
  userId: number
  email: string
  role: string
}

export const signToken = (payload: JwtPayload): string => {
  return (jwt as any).sign(payload, ENV.JWT_SECRET, { expiresIn: '7d' })
}

export const verifyToken = (token: string): JwtPayload => {
  return (jwt as any).verify(token, ENV.JWT_SECRET) as JwtPayload
}
