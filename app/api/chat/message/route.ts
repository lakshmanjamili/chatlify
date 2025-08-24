import { NextRequest } from 'next/server';
import { generateLLM } from '@/lib/llm/provider';
import { getSupabaseAdmin } from '@/lib/supabase/server';
import { verifyWidgetToken } from '@/lib/security/widget';

export async function POST(req: NextRequest) {
  try {
    const { projectId, sessionId, message, domain, ts, token } = await req.json();
    if (process.env.WIDGET_SIGNING_SECRET) {
      const ok = verifyWidgetToken(String(token || ''), { projectId: String(projectId || 'demo'), origin: String(domain || ''), ts: Number(ts || 0) });
      if (!ok) return new Response(JSON.stringify({ error: 'invalid_token' }), { status: 403 });
    }
    // Optional domain allowlist enforcement
    const sb = getSupabaseAdmin();
    if (sb && projectId && domain) {
      const { data } = await sb.from('projects').select('domain_allowlist').eq('id', projectId).single();
      const list: string[] = data?.domain_allowlist || [];
      if (list.length && !list.includes(String(domain))) {
        return new Response(JSON.stringify({ error: 'forbidden_domain' }), { status: 403 });
      }
    }
    const system = 'You are a helpful website assistant. Answer concisely and ask for name/email when appropriate to follow up.';
    // Fetch knowledge docs (basic RAG)
    let documents: { title?: string; content: string }[] | undefined = undefined;
    if (sb && projectId) {
      const { data: docs } = await sb.from('knowledge_docs').select('title, content').eq('project_id', projectId).limit(6);
      if (docs && docs.length) documents = docs as any;
    }
    const reply = await generateLLM({ system, prompt: String(message || ''), documents });
    if (sb && sessionId && projectId) {
      await sb.from('chat_messages').insert([
        { session_id: sessionId, role: 'user', content: String(message || '') },
        { session_id: sessionId, role: 'assistant', content: String(reply || '') },
      ]);
    }
    return new Response(JSON.stringify({ reply }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  } catch (err) {
    return new Response(JSON.stringify({ error: 'invalid_request' }), { status: 400 });
  }
}


