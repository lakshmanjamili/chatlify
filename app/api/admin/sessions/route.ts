import { NextRequest } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase/server';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get('projectId');
  const sb = getSupabaseAdmin();
  if (!sb || !projectId) return new Response(JSON.stringify({ sessions: [] }), { status: 200 });
  const { data } = await sb.from('chat_sessions').select('id,started_at').eq('project_id', projectId).order('started_at',{ascending:false});
  return new Response(JSON.stringify({ sessions: data || [] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
}




