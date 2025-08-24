import { NextRequest } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/server'
import { auth } from '@clerk/nextjs/server'

export async function GET() {
  const { userId } = auth()
  if (!userId) return new Response(JSON.stringify({ active: false, reason: 'unauthenticated' }), { status: 200 })
  const sb = getSupabaseAdmin()
  if (!sb) return new Response(JSON.stringify({ active: false, reason: 'server' }), { status: 200 })
  const { data } = await sb.from('subscriptions').select('status, trial_ends_at, current_period_end').eq('owner_id', userId).maybeSingle()
  const now = Date.now()
  const trialOk = data?.trial_ends_at ? new Date(data.trial_ends_at).getTime() > now : false
  const paidOk = data?.status && ['active','trialing','past_due','incomplete'].includes(data.status)
  return new Response(JSON.stringify({ active: Boolean(trialOk || paidOk), details: data || null }), { status: 200, headers: { 'Content-Type': 'application/json' } })
}


