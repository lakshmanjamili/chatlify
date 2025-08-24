import { NextRequest } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase/server';
import { verifyWidgetToken } from '@/lib/security/widget';

export async function POST(req: NextRequest) {
  const { projectId, origin, ts, token } = await req.json();
  if (process.env.WIDGET_SIGNING_SECRET) {
    const ok = verifyWidgetToken(String(token || ''), { projectId: String(projectId || 'demo'), origin: String(origin || ''), ts: Number(ts || 0) });
    if (!ok) return new Response(JSON.stringify({ error: 'invalid_token' }), { status: 403 });
  }
  const sessionId = crypto.randomUUID();
  const sb = getSupabaseAdmin();
  if (sb && projectId) {
    const { data: project } = await sb.from('projects').select('id').eq('id', projectId).single();
    if (project?.id) {
      await sb.from('chat_sessions').insert({ id: sessionId, project_id: projectId });
    }
  }
  return new Response(JSON.stringify({ sessionId }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}


