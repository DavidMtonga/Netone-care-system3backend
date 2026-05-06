import { getTransporter } from '../config/email'
import { ENV } from '../config/env'

export const sendEmail = async (to: string, subject: string, html: string): Promise<void> => {
  try {
    const t = await getTransporter()
    const info = await t.sendMail({ from: ENV.EMAIL_FROM, to, subject, html })
    console.log(`[EMAIL] Sent to ${to} | Subject: ${subject}`)
    if (info.messageId) {
      const previewUrl = require('nodemailer').getTestMessageUrl(info)
      if (previewUrl) console.log(`[EMAIL] Preview URL: ${previewUrl}`)
    }
  } catch (err: any) {
    console.error('[EMAIL] Failed:', err.message)
  }
}

const wrap = (content: string) => `
<!DOCTYPE html><html><body style="margin:0;padding:20px;background:#0a0f1e;font-family:Arial,sans-serif;">
<div style="max-width:580px;margin:0 auto;background:#0e1628;border:1px solid #1e2d4f;border-radius:14px;overflow:hidden;">
  <div style="padding:24px 32px;border-bottom:1px solid #1e2d4f;background:#0a0f1e;">
    <span style="font-size:22px;font-weight:900;color:#f59e0b;">N</span><span style="font-size:22px;font-weight:700;color:#f0f4ff;">etOne</span>
    <span style="font-size:14px;color:#8899bb;margin-left:8px;">Care</span>
  </div>
  <div style="padding:32px;">${content}</div>
  <div style="padding:16px 32px;border-top:1px solid #1e2d4f;font-size:11px;color:#4a5a7a;">
    © ${new Date().getFullYear()} NetOne Zimbabwe &nbsp;·&nbsp; support@netone.co.zw &nbsp;·&nbsp; +263 4 700 0000
  </div>
</div></body></html>`

export const emailHtml = {
  otp: (name: string, otp: string) => wrap(`
    <h2 style="color:#f59e0b;margin:0 0 8px;">Verify Your Email Address</h2>
    <p style="color:#8899bb;margin:0 0 24px;">Hi ${name}, your one-time verification code is:</p>
    <div style="background:#141d35;border:2px solid #f59e0b;border-radius:12px;padding:28px;text-align:center;margin:0 0 24px;">
      <div style="font-family:monospace;font-size:48px;font-weight:900;letter-spacing:16px;color:#f59e0b;">${otp}</div>
      <div style="color:#8899bb;font-size:13px;margin-top:12px;">Expires in 10 minutes</div>
    </div>
    <p style="color:#4a5a7a;font-size:12px;">Never share this code. NetOne will never ask for it by phone.</p>`),

  welcome: (name: string) => wrap(`
    <h2 style="color:#f59e0b;margin:0 0 8px;">Welcome to NetOne Care!</h2>
    <p style="color:#8899bb;">Hi ${name}, your account is ready. You can now report device faults, track repairs, and get expert support.</p>
    <a href="${ENV.FRONTEND_URL}/dashboard" style="display:inline-block;margin-top:20px;background:#f59e0b;color:#0a0f1e;padding:12px 28px;border-radius:8px;font-weight:700;text-decoration:none;">Go to Dashboard</a>`),

  ticketCreated: (name: string, ticketId: string, category: string, device: string) => wrap(`
    <h2 style="color:#f59e0b;margin:0 0 8px;">Ticket Submitted Successfully</h2>
    <p style="color:#8899bb;">Hi ${name}, your support ticket has been received.</p>
    <div style="background:#141d35;border-left:4px solid #f59e0b;padding:16px 20px;border-radius:0 8px 8px 0;margin:20px 0;">
      <div style="font-size:11px;color:#8899bb;text-transform:uppercase;letter-spacing:0.1em;margin-bottom:4px;">Ticket Reference</div>
      <div style="font-family:monospace;font-size:24px;font-weight:900;color:#f59e0b;">${ticketId}</div>
      <div style="color:#8899bb;font-size:13px;margin-top:6px;">${category} — ${device}</div>
    </div>
    <p style="color:#8899bb;">Our sales team will verify your warranty within 2–4 hours and assign an engineer.</p>
    <a href="${ENV.FRONTEND_URL}/my-tickets" style="display:inline-block;margin-top:16px;background:#f59e0b;color:#0a0f1e;padding:12px 28px;border-radius:8px;font-weight:700;text-decoration:none;">Track My Ticket</a>`),

  warrantyVerified: (name: string, ticketId: string, status: string, chargeNote?: string) => wrap(`
    <h2 style="color:#f59e0b;margin:0 0 8px;">Warranty Verification Update</h2>
    <p style="color:#8899bb;">Hi ${name}, your warranty for ticket <strong style="color:#f59e0b;">${ticketId}</strong> has been verified.</p>
    <div style="background:#141d35;border:1px solid ${status === 'active' ? '#10b981' : '#ef4444'};border-radius:8px;padding:14px 18px;margin:16px 0;">
      <strong style="color:${status === 'active' ? '#10b981' : '#ef4444'};">Status: ${status.toUpperCase()}</strong>
      ${chargeNote ? `<p style="color:#8899bb;margin:8px 0 0;font-size:13px;">${chargeNote}</p>` : ''}
    </div>
    <p style="color:#8899bb;">An engineer has been assigned and will be in touch shortly.</p>
    <a href="${ENV.FRONTEND_URL}/my-tickets" style="display:inline-block;margin-top:16px;background:#f59e0b;color:#0a0f1e;padding:12px 28px;border-radius:8px;font-weight:700;text-decoration:none;">View Ticket</a>`),

  deviceReady: (name: string, ticketId: string, resolution: string) => wrap(`
    <h2 style="color:#10b981;margin:0 0 8px;">✓ Device Ready for Pickup</h2>
    <p style="color:#8899bb;">Hi ${name}, your device for ticket <strong style="color:#f59e0b;">${ticketId}</strong> has been repaired.</p>
    <div style="background:#141d35;border-left:4px solid #10b981;padding:16px 20px;border-radius:0 8px 8px 0;margin:16px 0;">
      <div style="font-size:11px;color:#8899bb;text-transform:uppercase;letter-spacing:0.1em;margin-bottom:6px;">Resolution</div>
      <div style="color:#f0f4ff;font-size:14px;">${resolution}</div>
    </div>
    <p style="color:#8899bb;">Collect Mon–Fri, 8am–5pm. Bring your ticket reference.</p>
    <a href="${ENV.FRONTEND_URL}/my-tickets" style="display:inline-block;margin-top:16px;background:#10b981;color:#fff;padding:12px 28px;border-radius:8px;font-weight:700;text-decoration:none;">Rate Experience</a>`),

  passwordReset: (name: string, link: string) => wrap(`
    <h2 style="color:#f59e0b;margin:0 0 8px;">Password Reset Request</h2>
    <p style="color:#8899bb;">Hi ${name}, click below to reset your password. Link expires in 1 hour.</p>
    <a href="${link}" style="display:inline-block;margin-top:20px;background:#f59e0b;color:#0a0f1e;padding:12px 28px;border-radius:8px;font-weight:700;text-decoration:none;">Reset Password</a>
    <p style="color:#4a5a7a;font-size:12px;margin-top:20px;">Didn't request this? Ignore this email.</p>`),

  newReply: (name: string, ticketId: string, msg: string, from: string) => wrap(`
    <h2 style="color:#0ea5e9;margin:0 0 8px;">New Message — ${ticketId}</h2>
    <p style="color:#8899bb;">Hi ${name}, ${from} sent you a message:</p>
    <div style="background:#141d35;border:1px solid #1e2d4f;border-radius:8px;padding:16px;margin:16px 0;color:#f0f4ff;font-size:14px;line-height:1.6;">${msg}</div>
    <a href="${ENV.FRONTEND_URL}/my-tickets" style="display:inline-block;margin-top:4px;background:#0ea5e9;color:#fff;padding:12px 28px;border-radius:8px;font-weight:700;text-decoration:none;">Reply Now</a>`),
}
