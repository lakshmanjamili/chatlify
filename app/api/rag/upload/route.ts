import { NextRequest } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData()
    const projectId = String(form.get('projectId') || '')
    const container = String(form.get('container') || 'kb')
    const file = form.get('file') as File | null
    if (!projectId || !file) return new Response(JSON.stringify({ error: 'missing_fields' }), { status: 400 })
    const sb = getSupabaseAdmin()
    if (!sb) return new Response(JSON.stringify({ error: 'server_unavailable' }), { status: 503 })
    const { data: proj } = await sb.from('projects').select('owner_id').eq('id', projectId).single()
    const ownerId = proj?.owner_id
    if (!ownerId) return new Response(JSON.stringify({ error: 'project_not_found' }), { status: 404 })

    const bucket = process.env.SUPABASE_KB_BUCKET || 'chatlify-kb'
    const arrayBuf = await file.arrayBuffer()
    const fileBytes = new Uint8Array(arrayBuf)
    const safeName = `${Date.now()}-${(file.name||'upload.pdf').replace(/[^a-zA-Z0-9._-]/g,'_')}`
    const objectPath = `${projectId}/${container}/${safeName}`
    const { error: upErr } = await sb.storage.from(bucket).upload(objectPath, fileBytes, { upsert: true, contentType: file.type || 'application/pdf' })
    if (upErr) return new Response(JSON.stringify({ error: 'upload_failed' }), { status: 500 })

    const publicUrl = sb.storage.from(bucket).getPublicUrl(objectPath).data.publicUrl
    await sb.from('knowledge_docs').insert({ project_id: projectId, title: file.name, content: `STORAGE:${bucket}/${objectPath}`, source: 'pdf' })
    return new Response(JSON.stringify({ ok: true, url: publicUrl, path: `${bucket}/${objectPath}` }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  } catch (e) {
    return new Response(JSON.stringify({ error: 'invalid_request' }), { status: 400 })
  }
}


