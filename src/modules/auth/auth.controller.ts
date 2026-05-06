import { Request, Response } from 'express'
import { asyncHandler } from '../../utils/asyncHandler'
import * as AuthService from './auth.service'

export const initiateRegister = asyncHandler(async (req: Request, res: Response) => {
  const data = await AuthService.initiateRegister(req.body)
  res.status(200).json({ success: true, ...data })
})

export const verifyOtp = asyncHandler(async (req: Request, res: Response) => {
  const { email, otp } = req.body
  const data = await AuthService.verifyOtp(email, otp)
  res.status(201).json({ success: true, message: 'Account verified successfully', data })
})

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body
  const data = await AuthService.loginUser(email, password)
  res.json({ success: true, message: 'Login successful', data })
})

export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  await AuthService.requestPasswordReset(req.body.email)
  res.json({ success: true, message: 'If that email exists, a reset link has been sent.' })
})

export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  await AuthService.resetPassword(req.body.token, req.body.password)
  res.json({ success: true, message: 'Password reset successfully' })
})

export const getMe = asyncHandler(async (req: Request, res: Response) => {
  const user = await AuthService.getMe(req.user!.userId)
  res.json({ success: true, data: user })
})
