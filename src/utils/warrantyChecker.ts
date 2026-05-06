export const checkWarranty = (d: string | Date): { status: 'active' | 'expired'; daysRemaining: number } => {
  if (!d) return { status: 'expired', daysRemaining: 0 }
  const days = Math.ceil((new Date(d).getTime() - Date.now()) / 86400000)
  return { status: days > 0 ? 'active' : 'expired', daysRemaining: Math.max(0, days) }
}
