import { auth } from '@clerk/nextjs/server'
import { getSupabaseAdmin } from '@/lib/supabase/server'

export async function POST() {
  const { userId, sessionClaims } = auth()
  if (!userId) return new Response(JSON.stringify({ ok: false, reason: 'unauthenticated' }), { status: 200 })
  const email = (sessionClaims && (sessionClaims as any).email) || null
  const name = (sessionClaims && (sessionClaims as any).name) || null
  const sb = getSupabaseAdmin()
  if (!sb) return new Response(JSON.stringify({ ok: false, reason: 'server' }), { status: 200 })
  await sb.from('users').upsert({ user_id: userId, email, name, updated_at: new Date().toISOString() })
  return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } })
}


