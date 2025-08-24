import { NextRequest } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase/server';
import { auth } from '@clerk/nextjs/server';

export async function POST(req: NextRequest) {
  const { name } = await req.json();
  const sb = getSupabaseAdmin();
  const { userId } = auth();
  const ownerId = userId || 'anon';
  const project = { id: crypto.randomUUID(), name: String(name || 'Untitled') } as any;
  if (sb) {
    await sb.from('projects').insert({ id: project.id, name: project.name, owner_id: ownerId });
    await sb.from('project_members').upsert({ project_id: project.id, user_id: ownerId, role: 'owner' });
  }
  return new Response(JSON.stringify({ project }), { status: 200, headers: { 'Content-Type': 'application/json' } });
}

export async function GET() {
  const sb = getSupabaseAdmin();
  const { userId } = auth();
  if (!sb) return new Response(JSON.stringify({ projects: [] }), { status: 200 });
  let q = sb.from('projects').select('id,name,domain_allowlist,system_prompt,owner_id').order('created_at',{ascending:false});
  if (userId) q = q.eq('owner_id', userId) as any;
  const { data } = await q;
  return new Response(JSON.stringify({ projects: data || [] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
}

export async function PUT(req: NextRequest) {
  const { id, domain_allowlist, system_prompt } = await req.json();
  const sb = getSupabaseAdmin();
  if (sb && id) {
    await sb.from('projects').update({ domain_allowlist, system_prompt }).eq('id', id);
  }
  return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
}


