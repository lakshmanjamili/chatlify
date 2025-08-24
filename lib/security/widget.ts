import crypto from 'crypto'

type TokenParams = { projectId: string; origin?: string; ts: number }

function hmac(input: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(input).digest('hex')
}

export function signWidgetToken(params: TokenParams): string {
  const secret = process.env.WIDGET_SIGNING_SECRET || ''
  if (!secret) throw new Error('WIDGET_SIGNING_SECRET not set')
  const base = `${params.projectId}|${params.origin || ''}|${params.ts}`
  return hmac(base, secret)
}

export function verifyWidgetToken(token: string | undefined, params: TokenParams, maxAgeMs = 60 * 60 * 1000): boolean {
  if (!token) return false
  const secret = process.env.WIDGET_SIGNING_SECRET || ''
  if (!secret) return false
  const now = Date.now()
  if (Math.abs(now - params.ts) > maxAgeMs) return false
  const base = `${params.projectId}|${params.origin || ''}|${params.ts}`
  const expected = hmac(base, secret)
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(token))
}


