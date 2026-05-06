import { Request, Response } from 'express'

const GROQ_KEY = process.env.GROQ_API_KEY ?? ''
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions'

const SYS = `You are NetOne Care AI — friendly expert support for NetOne Zimbabwe products.
Devices: Neo Lite 14/14a/14S/14P, Neo Pro 15 Inspire/15/15P (laptops), Neo Pulse 5/7 (phones), Neo Fusion A5 (desktop), Neo Tablet T606.
Help diagnose issues, give step-by-step fixes, keep responses under 200 words, be concise and professional.
If unfixable remotely, advise submitting a support ticket. Never guess — say if unsure.`

export const chatWithAI = async (req: Request, res: Response) => {
  const { message, history = [] } = req.body

  if (!message?.trim())
    return res.status(400).json({ success: false, message: 'Message is required' })

  if (!GROQ_KEY)
    return res.status(503).json({ success: false, message: 'AI not configured on server' })

  const messages = [
    { role: 'system', content: SYS },
    ...history.slice(-6).map((m: { role: string; text: string }) => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      content: m.text,
    })),
    { role: 'user', content: message },
  ]

  try {
    const groqRes = await fetch(GROQ_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GROQ_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        messages,
        max_tokens: 400,
        temperature: 0.7,
      }),
    })

    if (!groqRes.ok) {
      const err = await groqRes.json().catch(() => ({})) as any
      console.error('Groq error:', groqRes.status, err)
      return res.status(502).json({
        success: false,
        message: groqRes.status === 429
          ? 'AI is busy, please try again in a moment.'
          : 'AI temporarily unavailable.',
      })
    }

    const data = await groqRes.json() as any
    const reply = data?.choices?.[0]?.message?.content ?? 'No response. Please try again.'
    return res.json({ success: true, data: { reply } })
  } catch (err) {
    console.error('AI controller error:', err)
    return res.status(500).json({ success: false, message: 'Server error contacting AI.' })
  }
}