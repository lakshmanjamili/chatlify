import { NextRequest } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/server'
import { verifyWidgetToken } from '@/lib/security/widget'

export async function POST(req: NextRequest) {
  try {
    const { projectId, sessionId, name, email, phone, consent, origin, ts, token } = await req.json()
    if (!projectId) return new Response(JSON.stringify({ error: 'missing_project' }), { status: 400 })
    if (process.env.WIDGET_SIGNING_SECRET) {
      const ok = verifyWidgetToken(String(token || ''), { projectId: String(projectId), origin: String(origin || ''), ts: Number(ts || 0) })
      if (!ok) return new Response(JSON.stringify({ error: 'invalid_token' }), { status: 403 })
    }
    const sb = getSupabaseAdmin()
    if (!sb) return new Response(JSON.stringify({ error: 'server_unavailable' }), { status: 503 })
    const { data: lead, error } = await sb.from('leads').insert({ project_id: projectId, name, email, phone, consent: !!consent }).select('*').single()
    if (error) return new Response(JSON.stringify({ error: 'db_error' }), { status: 500 })
    if (sessionId && lead?.id) {
      await sb.from('chat_sessions').update({ lead_id: lead.id }).eq('id', sessionId)
    }
    return new Response(JSON.stringify({ lead }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  } catch {
    return new Response(JSON.stringify({ error: 'invalid_request' }), { status: 400 })
  }
}


