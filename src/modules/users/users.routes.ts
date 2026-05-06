import { Router } from 'express'
import * as C from './users.controller'
import { authenticate } from '../../middleware/authenticate'
import { authorize } from '../../middleware/authorize'
const r = Router()
r.use(authenticate)
r.get ('/',                authorize('admin','superadmin'), C.getAll)
r.get ('/engineers',       authorize('admin','superadmin','sales'), C.engineers)
r.get ('/:id',             authorize('admin','superadmin'), C.getOne)
r.patch('/me',             C.updateMe)
r.post('/',                authorize('admin','superadmin'), C.create)
r.patch('/:id/toggle',     authorize('admin','superadmin'), C.toggle)
export default r
