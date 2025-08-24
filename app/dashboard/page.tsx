'use client';
import { useEffect, useMemo, useState } from 'react';

type Project = { id: string; name: string; domain_allowlist?: string[]; system_prompt?: string };
type Lead = { id: string; name: string|null; email: string|null; phone: string|null; created_at: string };
type Session = { id: string; started_at: string };
type Message = { id: string; session_id: string; role: 'user'|'assistant'; content: string; created_at: string };

export default function DashboardPage() {
  const [tab, setTab] = useState<'projects'|'settings'|'knowledge'|'leads'|'history'|'analytics'>('projects');
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProject, setActiveProject] = useState<string|undefined>(undefined);
  const [name, setName] = useState('');
  const [domains, setDomains] = useState('');
  const [prompt, setPrompt] = useState('');
  const [leads, setLeads] = useState<Lead[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [entitled, setEntitled] = useState<boolean>(false);
  const [checkoutUrl, setCheckoutUrl] = useState<string>('');
  const [kbContent, setKbContent] = useState('');
  const [kbTitle, setKbTitle] = useState('');
  const [kbUrl, setKbUrl] = useState('');
  const [uploading, setUploading] = useState<boolean>(false);

  useEffect(() => {
    (async () => {
      // ensure user profile exists
      await fetch('/api/user/init', { method: 'POST' });
      const r = await fetch('/api/projects');
      const j = await r.json();
      setProjects(j?.projects || []);
      if (!activeProject && j?.projects?.[0]?.id) setActiveProject(j.projects[0].id);
      const er = await fetch('/api/billing/entitlement');
      const ej = await er.json();
      setEntitled(Boolean(ej?.active));
    })();
  }, []);

  useEffect(() => {
    if (!activeProject) return;
    (async () => {
      const [lr, hr, mr] = await Promise.all([
        fetch(`/api/admin/leads?projectId=${activeProject}`),
        fetch(`/api/admin/sessions?projectId=${activeProject}`),
        fetch(`/api/admin/messages?projectId=${activeProject}`),
      ]);
      setLeads((await lr.json())?.leads || []);
      setSessions((await hr.json())?.sessions || []);
      setMessages((await mr.json())?.messages || []);
    })();
  }, [activeProject]);

  async function createProject() {
    if (!name.trim()) return;
    const res = await fetch('/api/projects', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) });
    const json = await res.json();
    if (json?.project) setProjects(p => [json.project, ...p]);
    setName('');
  }

  async function saveSettings() {
    if (!activeProject) return;
    const domain_allowlist = domains.split(',').map(s=>s.trim()).filter(Boolean);
    await fetch('/api/projects', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: activeProject, domain_allowlist, system_prompt: prompt }) });
    setProjects(ps => ps.map(p => p.id === activeProject ? { ...p, domain_allowlist, system_prompt: prompt } : p));
  }

  async function startCheckout() {
    try {
      const res = await fetch('/api/billing/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_ID || 'price_25_month',
        successUrl: `${location.origin}/dashboard`,
        cancelUrl: `${location.origin}/dashboard`,
        ownerId: 'self',
      }) });
      const j = await res.json();
      if (j?.url) location.href = j.url;
    } catch {}
  }

  async function addKnowledge(kind: 'text'|'url') {
    if (!activeProject) return;
    const content = kind === 'text' ? kbContent : `URL: ${kbUrl}`;
    if (!content.trim()) return;
    await fetch('/api/rag/doc', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ projectId: activeProject, title: kbTitle || (kind==='url'?kbUrl:'Note'), content, source: kind }) });
    setKbContent(''); setKbTitle(''); setKbUrl('');
  }

  async function uploadPdf(e: React.ChangeEvent<HTMLInputElement>) {
    if (!activeProject) return;
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append('projectId', activeProject);
      form.append('container', 'kb');
      form.append('file', file);
      await fetch('/api/rag/upload', { method: 'POST', body: form });
    } finally {
      setUploading(false);
      (e.target as any).value = '';
    }
  }

  const project = useMemo(() => projects.find(p => p.id === activeProject), [projects, activeProject]);

  return (
    <main className="px-6 py-10 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Admin {entitled ? '' : '(Free Trial)'}</h1>
        <div className="flex gap-2 text-sm">
          {(['projects','settings','knowledge','leads','history','analytics'] as const).map(t => (
            <button key={t} onClick={()=>setTab(t)} className={`px-3 py-2 rounded-lg ${tab===t?'bg-white/15':'bg-white/5 hover:bg-white/10'}`}>{t}</button>
          ))}
        </div>
      </div>

      {!entitled && (
        <div className="glass rounded-2xl p-4 mb-6 flex items-center justify-between">
          <div className="text-sm text-neutral-300">Unlock full features with the $25/mo plan. 7-day free trial.</div>
          <button onClick={startCheckout} className="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 font-semibold">Start Trial</button>
        </div>
      )}

      {tab==='projects' && (
        <div>
          <div className="glass rounded-2xl p-4 mb-6 flex gap-3">
            <input value={name} onChange={e=>setName(e.target.value)} placeholder="Project name" className="flex-1 bg-transparent outline-none px-3 py-2 rounded-lg border border-white/10" />
            <button onClick={createProject} className="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 font-semibold">Create</button>
          </div>
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map(p => (
              <li key={p.id} className={`glass rounded-2xl p-4 ${activeProject===p.id?'ring-2 ring-brand-600':''}`}>
                <div className="flex items-center justify-between">
                  <div className="font-semibold">{p.name}</div>
                  <button onClick={()=>setActiveProject(p.id)} className="text-xs bg-white/10 hover:bg-white/20 px-3 py-1 rounded-md">Select</button>
                </div>
                <div className="mt-3 text-sm text-neutral-300">Embed:</div>
                <pre className="text-xs bg-black/40 p-3 rounded-lg overflow-x-auto mt-2">{`<script src="https://your-domain/widget.js" defer></script>\n<script>\n  window.Chatlify && window.Chatlify.init({ projectId: '${p.id}' })\n</script>`}</pre>
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab==='settings' && project && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="glass rounded-2xl p-5">
            <h2 className="font-semibold mb-3">Domain allowlist</h2>
            <input value={domains} onChange={e=>setDomains(e.target.value)} placeholder="example.com, app.example.com" className="w-full bg-transparent outline-none px-3 py-2 rounded-lg border border-white/10" />
            <p className="text-xs text-neutral-400 mt-2">Only these domains can embed your widget.</p>
          </div>
          <div className="glass rounded-2xl p-5">
            <h2 className="font-semibold mb-3">System prompt</h2>
            <textarea value={prompt} onChange={e=>setPrompt(e.target.value)} rows={6} placeholder="Assistant rules and tone" className="w-full bg-transparent outline-none px-3 py-2 rounded-lg border border-white/10" />
            <div className="mt-3"><button onClick={saveSettings} className="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 font-semibold">Save</button></div>
          </div>
        </div>
      )}

      {tab==='knowledge' && project && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="glass rounded-2xl p-5">
            <h2 className="font-semibold mb-3">Add text note</h2>
            <input value={kbTitle} onChange={e=>setKbTitle(e.target.value)} placeholder="Title" className="w-full bg-transparent outline-none px-3 py-2 rounded-lg border border-white/10 mb-2" />
            <textarea value={kbContent} onChange={e=>setKbContent(e.target.value)} rows={8} placeholder="Paste knowledge here..." className="w-full bg-transparent outline-none px-3 py-2 rounded-lg border border-white/10" />
            <div className="mt-3"><button onClick={()=>addKnowledge('text')} className="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 font-semibold">Save</button></div>
          </div>
          <div className="glass rounded-2xl p-5">
            <h2 className="font-semibold mb-3">Add URL</h2>
            <input value={kbTitle} onChange={e=>setKbTitle(e.target.value)} placeholder="Title (optional)" className="w-full bg-transparent outline-none px-3 py-2 rounded-lg border border-white/10 mb-2" />
            <input value={kbUrl} onChange={e=>setKbUrl(e.target.value)} placeholder="https://example.com" className="w-full bg-transparent outline-none px-3 py-2 rounded-lg border border-white/10" />
            <div className="mt-3"><button onClick={()=>addKnowledge('url')} className="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 font-semibold">Save</button></div>
            <p className="text-xs text-neutral-400 mt-2">Fetching and parsing URL content is planned; for now, the URL string is saved as a reference and can be crawled by a background job.</p>
            <div className="mt-6">
              <h3 className="font-semibold mb-2">Upload PDF</h3>
              <input type="file" accept="application/pdf" onChange={uploadPdf} />
              {uploading && <div className="text-xs text-neutral-400 mt-2">Uploading…</div>}
            </div>
          </div>
        </div>
      )}

      {tab==='leads' && (
        <div className="glass rounded-2xl p-5 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-neutral-400">
              <tr><th className="text-left p-2">Name</th><th className="text-left p-2">Email</th><th className="text-left p-2">Phone</th><th className="text-left p-2">Created</th></tr>
            </thead>
            <tbody>
              {leads.map(l => (
                <tr key={l.id} className="border-t border-white/10">
                  <td className="p-2">{l.name||'-'}</td>
                  <td className="p-2">{l.email||'-'}</td>
                  <td className="p-2">{l.phone||'-'}</td>
                  <td className="p-2">{new Date(l.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab==='history' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="glass rounded-2xl p-5">
            <h2 className="font-semibold mb-3">Sessions</h2>
            <ul className="text-sm space-y-2 max-h-[420px] overflow-auto">
              {sessions.map(s => (
                <li key={s.id} className="bg-white/5 rounded-md p-2">{s.id.slice(0,8)} · {new Date(s.started_at).toLocaleString()}</li>
              ))}
            </ul>
          </div>
          <div className="glass rounded-2xl p-5">
            <h2 className="font-semibold mb-3">Messages</h2>
            <div className="text-sm space-y-2 max-h-[420px] overflow-auto">
              {messages.map(m => (
                <div key={m.id} className="bg-white/5 rounded-md p-2">
                  <div className="text-xs text-neutral-400">{m.role} · {new Date(m.created_at).toLocaleString()}</div>
                  <div>{m.content}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab==='analytics' && (
        <div className="glass rounded-2xl p-8 text-sm text-neutral-300">
          <h2 className="font-semibold mb-4">Simple Analytics</h2>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-white/5 rounded-xl p-4">
              <div className="text-xs text-neutral-400">Sessions</div>
              <div className="text-2xl font-bold">{sessions.length}</div>
            </div>
            <div className="bg-white/5 rounded-xl p-4">
              <div className="text-xs text-neutral-400">Messages</div>
              <div className="text-2xl font-bold">{messages.length}</div>
            </div>
            <div className="bg-white/5 rounded-xl p-4">
              <div className="text-xs text-neutral-400">Leads</div>
              <div className="text-2xl font-bold">{leads.length}</div>
            </div>
          </div>
          <div className="mt-6">
            <div className="text-xs text-neutral-400 mb-2">Messages over time</div>
            <div className="h-24 bg-gradient-to-r from-brand-600/30 to-cyan-500/20 rounded-xl" />
          </div>
        </div>
      )}
    </main>
  );
}


