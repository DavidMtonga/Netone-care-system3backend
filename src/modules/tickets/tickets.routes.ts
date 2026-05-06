import { Router } from 'express'
import * as C from './tickets.controller'
import { authenticate } from '../../middleware/authenticate'
import { authorize } from '../../middleware/authorize'
const r = Router()
r.use(authenticate)
r.get ('/',                 C.getAll)
r.post('/',                 C.create)
r.get ('/:id',              C.getOne)
r.patch('/:id/verify',      authorize('sales','admin','superadmin'), C.verify)
r.patch('/:id/close',       authorize('engineer','admin','superadmin'), C.close)
r.patch('/:id/rate',        authorize('client'), C.rate)
r.patch('/:id/status',      authorize('admin','superadmin'), C.updateStatus)
export default r
