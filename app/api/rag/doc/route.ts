import { NextRequest } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  try {
    const { projectId, title, content, source } = await req.json()
    if (!projectId || !content) return new Response(JSON.stringify({ error: 'missing_fields' }), { status: 400 })
    const sb = getSupabaseAdmin()
    if (!sb) return new Response(JSON.stringify({ error: 'server_unavailable' }), { status: 503 })
    // Entitlement gating: resolve project owner and verify subscription/trial
    const { data: proj } = await sb.from('projects').select('owner_id').eq('id', projectId).single()
    const ownerId = proj?.owner_id
    if (!ownerId) return new Response(JSON.stringify({ error: 'project_not_found' }), { status: 404 })
    const { data: sub } = await sb.from('subscriptions').select('status, trial_ends_at').eq('owner_id', ownerId).maybeSingle()
    const now = Date.now()
    const trialOk = sub?.trial_ends_at ? new Date(sub.trial_ends_at).getTime() > now : false
    const paidOk = sub?.status && ['active','trialing','past_due','incomplete'].includes(sub.status)
    if (!trialOk && !paidOk) return new Response(JSON.stringify({ error: 'payment_required' }), { status: 402 })
    const { data, error } = await sb.from('knowledge_docs').insert({ project_id: projectId, title, content, source }).select('*').single()
    if (error) return new Response(JSON.stringify({ error: 'db_error' }), { status: 500 })
    return new Response(JSON.stringify({ doc: data }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  } catch {
    return new Response(JSON.stringify({ error: 'invalid_request' }), { status: 400 })
  }
}


