import { NextRequest } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/server'
import { signWidgetToken } from '@/lib/security/widget'

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url)
    const projectId = url.searchParams.get('projectId') || ''
    const origin = url.searchParams.get('origin') || ''
    const ts = Number(url.searchParams.get('ts') || Date.now())

    if (!projectId) return new Response(JSON.stringify({ error: 'missing_project' }), { status: 400 })

    // Demo bypass: do not require secret or allowlist
    if (projectId === 'demo') {
      try {
        const token = signWidgetToken({ projectId, origin, ts })
        return new Response(JSON.stringify({ token }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      } catch {
        return new Response(JSON.stringify({ token: '' }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      }
    }

    const sb = getSupabaseAdmin()
    if (!sb) return new Response(JSON.stringify({ error: 'server_unavailable' }), { status: 503 })

    const { data, error } = await sb.from('projects').select('domain_allowlist').eq('id', projectId).single()
    if (error) return new Response(JSON.stringify({ error: 'project_not_found' }), { status: 404 })
    const allow: string[] = data?.domain_allowlist || []
    if (allow.length && !allow.includes(String(origin))) {
      return new Response(JSON.stringify({ error: 'forbidden_domain' }), { status: 403 })
    }

    const token = signWidgetToken({ projectId, origin, ts })
    return new Response(JSON.stringify({ token }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  } catch {
    return new Response(JSON.stringify({ error: 'invalid_request' }), { status: 400 })
  }
}


