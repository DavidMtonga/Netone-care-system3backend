import { query } from '../../config/db'
import { AppError } from '../../utils/AppError'
import { sendEmail, emailHtml } from '../../emails/emailService'

export const addReply = async (ticketId: number, userId: number, role: string, message: string, isInternal: boolean) => {
  const tr = await query('SELECT * FROM tickets WHERE id=$1', [ticketId])
  if (!tr.rows.length) throw new AppError('Ticket not found', 404)
  const ticket = tr.rows[0]

  if (role === 'client'   && ticket.client_id   !== userId) throw new AppError('Access denied', 403)
  if (role === 'engineer' && ticket.engineer_id  !== userId) throw new AppError('Access denied', 403)

  const r = await query(
    'INSERT INTO ticket_replies (ticket_id,user_id,message,is_internal) VALUES ($1,$2,$3,$4) RETURNING *',
    [ticketId, userId, message, isInternal]
  )
  await query('UPDATE tickets SET updated_at=NOW() WHERE id=$1', [ticketId])

  if (!isInternal) {
    let notifyId: number | null = role === 'client' ? ticket.engineer_id : ticket.client_id
    if (notifyId) {
      const u = await query('SELECT email,first_name,role FROM users WHERE id=$1', [notifyId])
      if (u.rows.length) {
        const from = role === 'client' ? 'The customer' : 'Your engineer'
        sendEmail(u.rows[0].email, `New message on ${ticket.ticket_id}`,
          emailHtml.newReply(u.rows[0].first_name, ticket.ticket_id, message.slice(0, 400), from)
        ).catch(console.error)
        query(`INSERT INTO notifications (user_id,title,message,type,ticket_id) VALUES ($1,$2,$3,'reply',$4)`,
          [notifyId, `New reply on ${ticket.ticket_id}`, message.slice(0, 100), ticketId]
        ).catch(console.error)
      }
    }
  }
  return r.rows[0]
}

export const getReplies = async (ticketId: number, role: string) => {
  const r = await query(
    `SELECT r.*, u.first_name||' '||u.last_name AS author_name, u.role AS author_role
     FROM ticket_replies r JOIN users u ON r.user_id=u.id
     WHERE r.ticket_id=$1 AND (r.is_internal=false OR $2 IN ('engineer','sales','admin','superadmin'))
     ORDER BY r.created_at ASC`,
    [ticketId, role]
  )
  return r.rows
}
