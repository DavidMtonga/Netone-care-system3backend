import { query } from '../config/db'

export const generateTicketId = async (): Promise<string> => {
  const year = new Date().getFullYear()
  
  // Keep trying until we get a unique ID
  let attempts = 0
  while (attempts < 10) {
    const result = await query(
      `SELECT COUNT(*) as c FROM tickets WHERE EXTRACT(YEAR FROM created_at) = $1`,
      [year]
    )
    const count = parseInt(result.rows[0].c, 10) + 1 + attempts
    const ticketId = `NC-${year}-${String(count).padStart(4, '0')}`
    
    // Check it doesn't already exist
    const exists = await query('SELECT id FROM tickets WHERE ticket_id = $1', [ticketId])
    if (exists.rows.length === 0) return ticketId
    
    attempts++
  }
  
  // Fallback: use timestamp to guarantee uniqueness
  return `NC-${year}-${Date.now().toString().slice(-6)}`
}