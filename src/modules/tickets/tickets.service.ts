import { query } from '../../config/db'
import { AppError } from '../../utils/AppError'
import { generateTicketId } from '../../utils/generateTicketId'
import { checkWarranty } from '../../utils/warrantyChecker'
import { sendEmail, emailHtml } from '../../emails/emailService'

export const createTicket = async (data: any, creatorId: number, creatorRole: string) => {
  let clientId: number | null = creatorRole === 'client' ? creatorId : null

  if (creatorRole !== 'client' && data.clientEmail) {
    const ex = await query('SELECT id FROM users WHERE email=$1', [data.clientEmail])
    if (ex.rows.length) {
      clientId = ex.rows[0].id
    } else {
      const nu = await query(
        `INSERT INTO users (first_name,last_name,email,phone,password_hash,role,status)
         VALUES ($1,$2,$3,$4,'','client','active') RETURNING id`,
        [data.clientFirstName ?? 'Client', data.clientLastName ?? '', data.clientEmail, data.clientPhone ?? null]
      )
      clientId = nu.rows[0].id
    }
  } else if (creatorRole !== 'client' && data.clientId) {
    clientId = data.clientId
  }

  const ticketId = await generateTicketId()
  const asset = await query('SELECT warranty_expiry FROM assets WHERE serial_number=$1', [data.serialNumber])
  let warrantyStatus = 'unknown'
  if (asset.rows.length) warrantyStatus = checkWarranty(asset.rows[0].warranty_expiry).status

  const r = await query(
    `INSERT INTO tickets (ticket_id,client_id,device_type,device_model,serial_number,category,description,source,warranty_status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
    [ticketId, clientId, data.deviceType, data.deviceModel, data.serialNumber,
     data.category, data.description, data.source ?? 'web', warrantyStatus]
  )
  const ticket = r.rows[0]

  // Notify sales team
  await query(
    `INSERT INTO notifications (user_id,title,message,type,ticket_id)
     SELECT id,$1,$2,'ticket',$3 FROM users WHERE role='sales' AND status='active'`,
    [`New ticket: ${ticketId}`, `${data.category} on ${data.deviceModel} — needs warranty verification`, ticket.id]
  ).catch(console.error)

  // Email client
  if (clientId) {
    const client = await query('SELECT email, first_name FROM users WHERE id=$1', [clientId])
    if (client.rows.length) {
      sendEmail(client.rows[0].email, `Ticket ${ticketId} Submitted — NetOne Care`,
        emailHtml.ticketCreated(client.rows[0].first_name, ticketId, data.category, data.deviceModel)
      ).catch(console.error)
    }
  }

  return ticket
}

export const getTickets = async (userId: number, role: string, filters: any) => {
  const page = Math.max(1, filters.page ?? 1)
  const limit = Math.min(50, filters.limit ?? 20)
  const offset = (page - 1) * limit

  const conds: string[] = ['1=1']
  const params: any[] = []
  let i = 1

  if (role === 'client')   { conds.push(`t.client_id=$${i++}`);   params.push(userId) }
  if (role === 'engineer') { conds.push(`t.engineer_id=$${i++}`); params.push(userId) }
  if (filters.status)      { conds.push(`t.status=$${i++}`);      params.push(filters.status) }
  if (filters.warrantyStatus) { conds.push(`t.warranty_status=$${i++}`); params.push(filters.warrantyStatus) }

  const where = conds.join(' AND ')

  const [rows, count] = await Promise.all([
    query(
      `SELECT t.*,
         COALESCE(c.first_name||' '||c.last_name,'') AS client_name, c.email AS client_email, c.phone AS client_phone,
         COALESCE(e.first_name||' '||e.last_name,'—') AS engineer_name
       FROM tickets t
       LEFT JOIN users c ON t.client_id=c.id
       LEFT JOIN users e ON t.engineer_id=e.id
       WHERE ${where} ORDER BY t.created_at DESC LIMIT $${i} OFFSET $${i+1}`,
      [...params, limit, offset]
    ),
    query(`SELECT COUNT(*) FROM tickets t WHERE ${where}`, params),
  ])

  return { tickets: rows.rows, total: +count.rows[0].count, page, limit, totalPages: Math.ceil(+count.rows[0].count / limit) }
}

export const getTicketById = async (id: number, userId: number, role: string) => {
  const r = await query(
    `SELECT t.*,
       COALESCE(c.first_name||' '||c.last_name,'') AS client_name, c.email AS client_email, c.phone AS client_phone,
       COALESCE(e.first_name||' '||e.last_name,'—') AS engineer_name, e.email AS engineer_email
     FROM tickets t
     LEFT JOIN users c ON t.client_id=c.id
     LEFT JOIN users e ON t.engineer_id=e.id
     WHERE t.id=$1`,
    [id]
  )
  if (!r.rows.length) throw new AppError('Ticket not found', 404)
  const ticket = r.rows[0]

  if (role === 'client'   && ticket.client_id   !== userId) throw new AppError('Access denied', 403)
  if (role === 'engineer' && ticket.engineer_id  !== userId) throw new AppError('Access denied', 403)

  const replies = await query(
    `SELECT r.*, u.first_name||' '||u.last_name AS author_name, u.role AS author_role
     FROM ticket_replies r JOIN users u ON r.user_id=u.id
     WHERE r.ticket_id=$1 AND (r.is_internal=false OR $2 IN ('engineer','sales','admin','superadmin'))
     ORDER BY r.created_at ASC`,
    [id, role]
  )
  return { ...ticket, replies: replies.rows }
}

export const verifyWarranty = async (ticketId: number, salesId: number, data: any) => {
  const r = await query(
    `UPDATE tickets SET warranty_status=$1,engineer_id=$2,sales_id=$3,status='inprogress',
     charge_note=$4,sales_note=$5,verified_at=NOW(),updated_at=NOW() WHERE id=$6 RETURNING *`,
    [data.warrantyStatus, data.engineerId, salesId, data.chargeNote ?? null, data.salesNote ?? null, ticketId]
  )
  if (!r.rows.length) throw new AppError('Ticket not found', 404)
  const ticket = r.rows[0]

  const client = await query('SELECT email,first_name FROM users WHERE id=$1', [ticket.client_id])
  if (client.rows.length) {
    sendEmail(client.rows[0].email, `Warranty Verified — ${ticket.ticket_id}`,
      emailHtml.warrantyVerified(client.rows[0].first_name, ticket.ticket_id, data.warrantyStatus, data.chargeNote)
    ).catch(console.error)
    query(`INSERT INTO notifications (user_id,title,message,type,ticket_id) VALUES ($1,$2,$3,'warranty',$4)`,
      [ticket.client_id, 'Warranty Verified', `Your warranty for ${ticket.ticket_id} is ${data.warrantyStatus}`, ticket.id]
    ).catch(console.error)
  }
  return ticket
}

export const closeTicket = async (ticketId: number, engineerId: number, resolution: string) => {
  const r = await query(
    `UPDATE tickets SET status='closed',resolution=$1,closed_at=NOW(),updated_at=NOW()
     WHERE id=$2 AND engineer_id=$3 RETURNING *`,
    [resolution, ticketId, engineerId]
  )
  if (!r.rows.length) throw new AppError('Ticket not found or not authorized', 404)
  const ticket = r.rows[0]

  const client = await query('SELECT email,first_name FROM users WHERE id=$1', [ticket.client_id])
  if (client.rows.length) {
    sendEmail(client.rows[0].email, `Device Ready — ${ticket.ticket_id}`,
      emailHtml.deviceReady(client.rows[0].first_name, ticket.ticket_id, resolution)
    ).catch(console.error)
    query(`INSERT INTO notifications (user_id,title,message,type,ticket_id) VALUES ($1,'Device Ready for Pickup',$2,'ticket',$3)`,
      [ticket.client_id, `Your device for ${ticket.ticket_id} is ready for collection`, ticket.id]
    ).catch(console.error)
  }
  return ticket
}

export const rateTicket = async (ticketId: number, clientId: number, rating: number, comment?: string) => {
  const r = await query(
    `UPDATE tickets SET rating=$1,rating_comment=$2,updated_at=NOW()
     WHERE id=$3 AND client_id=$4 AND status='closed' RETURNING id,rating`,
    [rating, comment ?? null, ticketId, clientId]
  )
  if (!r.rows.length) throw new AppError('Ticket not found or not closed', 400)
  return r.rows[0]
}

export const updateTicketStatus = async (ticketId: number, status: string) => {
  const r = await query('UPDATE tickets SET status=$1,updated_at=NOW() WHERE id=$2 RETURNING *', [status, ticketId])
  if (!r.rows.length) throw new AppError('Ticket not found', 404)
  return r.rows[0]
}
