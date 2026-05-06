import nodemailer from 'nodemailer'
import { ENV } from './env'

let _transporter: any = null

export const getTransporter = async () => {
  if (_transporter) return _transporter

  if (ENV.EMAIL_USER && ENV.EMAIL_PASS) {
    _transporter = nodemailer.createTransport({
      host: ENV.EMAIL_HOST,
      port: ENV.EMAIL_PORT,
      secure: false,
      auth: { user: ENV.EMAIL_USER, pass: ENV.EMAIL_PASS },
      tls: { rejectUnauthorized: false },
    })
    console.log('[EMAIL] Using real SMTP:', ENV.EMAIL_HOST, '→', ENV.EMAIL_USER)
  } else {
    const testAccount = await nodemailer.createTestAccount()
    _transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: { user: testAccount.user, pass: testAccount.pass },
    })
    console.log('[EMAIL] Ethereal user:', testAccount.user)
    console.log('[EMAIL] Ethereal pass:', testAccount.pass)
    console.log('[EMAIL] Preview at: https://ethereal.email')
  }

  return _transporter
}