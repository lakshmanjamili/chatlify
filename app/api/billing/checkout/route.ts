import { NextRequest } from 'next/server'
import Stripe from 'stripe'
import { auth } from '@clerk/nextjs/server'

export async function POST(req: NextRequest) {
  try {
    const { priceId, successUrl, cancelUrl, customerEmail } = await req.json()
    const key = process.env.STRIPE_SECRET_KEY
    if (!key) return new Response(JSON.stringify({ error: 'stripe_unconfigured' }), { status: 500 })
    const stripe = new Stripe(key, { apiVersion: undefined as any })
    const { userId } = auth()
    const ownerId = userId || 'anon'
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: [ { price: priceId, quantity: 1 } ],
      success_url: successUrl,
      cancel_url: cancelUrl,
      customer_email: customerEmail,
      allow_promotion_codes: true,
      subscription_data: { trial_period_days: 7, metadata: { owner_id: ownerId || '' } },
      metadata: { owner_id: ownerId || '' }
    })
    return new Response(JSON.stringify({ url: session.url }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  } catch {
    return new Response(JSON.stringify({ error: 'invalid_request' }), { status: 400 })
  }
}


