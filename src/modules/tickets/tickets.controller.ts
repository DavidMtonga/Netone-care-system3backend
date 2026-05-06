import { Request, Response } from 'express'
import { asyncHandler } from '../../utils/asyncHandler'
import * as S from './tickets.service'

export const create       = asyncHandler(async (req: Request, res: Response) => { res.status(201).json({ success: true, data: await S.createTicket(req.body, req.user!.userId, req.user!.role) }) })
export const getAll       = asyncHandler(async (req: Request, res: Response) => { res.json({ success: true, data: await S.getTickets(req.user!.userId, req.user!.role, req.query) }) })
export const getOne       = asyncHandler(async (req: Request, res: Response) => { res.json({ success: true, data: await S.getTicketById(+req.params.id, req.user!.userId, req.user!.role) }) })
export const verify       = asyncHandler(async (req: Request, res: Response) => { res.json({ success: true, data: await S.verifyWarranty(+req.params.id, req.user!.userId, req.body) }) })
export const close        = asyncHandler(async (req: Request, res: Response) => { res.json({ success: true, data: await S.closeTicket(+req.params.id, req.user!.userId, req.body.resolution) }) })
export const rate         = asyncHandler(async (req: Request, res: Response) => { res.json({ success: true, data: await S.rateTicket(+req.params.id, req.user!.userId, req.body.rating, req.body.comment) }) })
export const updateStatus = asyncHandler(async (req: Request, res: Response) => { res.json({ success: true, data: await S.updateTicketStatus(+req.params.id, req.body.status) }) })
