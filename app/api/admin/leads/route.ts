import { NextRequest } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase/server';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get('projectId');
  const sb = getSupabaseAdmin();
  if (!sb || !projectId) return new Response(JSON.stringify({ leads: [] }), { status: 200 });
  const { data } = await sb.from('leads').select('*').eq('project_id', projectId).order('created_at',{ascending:false});
  return new Response(JSON.stringify({ leads: data || [] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
}




