import { Request, Response } from 'express'
import { asyncHandler } from '../../utils/asyncHandler'
import * as S from './users.service'

export const getAll     = asyncHandler(async (_req: Request, res: Response) => { res.json({ success: true, data: await S.getAllUsers() }) })
export const getOne     = asyncHandler(async (req: Request, res: Response) => { res.json({ success: true, data: await S.getUserById(+req.params.id) }) })
export const updateMe   = asyncHandler(async (req: Request, res: Response) => { res.json({ success: true, data: await S.updateUser(req.user!.userId, req.body) }) })
export const create     = asyncHandler(async (req: Request, res: Response) => { res.status(201).json({ success: true, data: await S.createStaff(req.body) }) })
export const toggle     = asyncHandler(async (req: Request, res: Response) => { res.json({ success: true, data: await S.toggleStatus(+req.params.id) }) })
export const engineers  = asyncHandler(async (_req: Request, res: Response) => { res.json({ success: true, data: await S.getEngineers() }) })
