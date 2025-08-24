import { NextRequest } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase/server';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get('projectId');
  const sb = getSupabaseAdmin();
  if (!sb || !projectId) return new Response(JSON.stringify({ messages: [] }), { status: 200 });
  const { data: sessions } = await sb.from('chat_sessions').select('id').eq('project_id', projectId);
  const sessionIds = (sessions||[]).map(s=>s.id);
  if (!sessionIds.length) return new Response(JSON.stringify({ messages: [] }), { status: 200 });
  const { data } = await sb.from('chat_messages').select('*').in('session_id', sessionIds).order('created_at',{ascending:false}).limit(500);
  return new Response(JSON.stringify({ messages: data || [] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
}




