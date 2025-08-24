import { NextRequest } from 'next/server'
import Stripe from 'stripe'
import { getSupabaseAdmin } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  const key = process.env.STRIPE_SECRET_KEY
  const whSecret = process.env.STRIPE_WEBHOOK_SECRET
  if (!key || !whSecret) return new Response('not configured', { status: 500 })
  const stripe = new Stripe(key, { apiVersion: undefined as any })
  const rawBody = await req.text()
  const sig = req.headers.get('stripe-signature') || ''
  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(rawBody, sig, whSecret)
  } catch (err) {
    return new Response('invalid signature', { status: 400 })
  }
  const sb = getSupabaseAdmin()
  if (!sb) return new Response('db unavailable', { status: 503 })

  switch (event.type) {
    case 'customer.subscription.created':
    case 'customer.subscription.updated': {
      const sub = event.data.object as Stripe.Subscription
      const ownerId = (sub.metadata && sub.metadata.owner_id) || ''
      if (!ownerId) break
      const currentEnd = (sub as any).current_period_end ? new Date(((sub as any).current_period_end as number) * 1000).toISOString() : null
      const trialEnd = (sub as any).trial_end ? new Date(((sub as any).trial_end as number) * 1000).toISOString() : null
      await sb.from('subscriptions').upsert({
        owner_id: ownerId,
        provider: 'stripe',
        customer_id: typeof sub.customer === 'string' ? sub.customer : sub.customer?.id,
        subscription_id: sub.id,
        price_id: typeof sub.items?.data?.[0]?.price?.id === 'string' ? sub.items.data[0].price.id : null,
        status: sub.status,
        current_period_end: currentEnd,
        trial_ends_at: trialEnd,
      }, { onConflict: 'owner_id' })
      break
    }
    case 'customer.subscription.deleted': {
      const sub = event.data.object as Stripe.Subscription
      const ownerId = (sub.metadata && sub.metadata.owner_id) || ''
      if (ownerId) {
        await sb.from('subscriptions').update({ status: 'canceled' }).eq('owner_id', ownerId)
      }
      break
    }
    default:
      break
  }
  return new Response('ok', { status: 200 })
}


