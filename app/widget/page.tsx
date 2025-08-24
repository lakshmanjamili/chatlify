'use client';
import { useEffect, useMemo, useRef, useState } from 'react';

export default function WidgetPage({ searchParams }: any) {
  const projectId = (searchParams && searchParams.projectId) || 'demo';
  const origin = (searchParams && searchParams.origin) || '';
  const ts = Number((searchParams && searchParams.ts) || 0);
  const token = (searchParams && searchParams.token) || '';
  const [messages, setMessages] = useState<{ role: 'user'|'assistant'; content: string }[]>([
    { role: 'assistant', content: 'Hi! How can I help you today?' }
  ]);
  const inputRef = useRef<HTMLInputElement>(null);
  const sessionIdRef = useRef<string>('');
  const [leadOpen, setLeadOpen] = useState<boolean>(false);
  const [lead, setLead] = useState<{ name: string; email: string; phone: string; consent: boolean }>({ name: '', email: '', phone: '', consent: true });

  useEffect(() => {
    // Tell parent minimal height to avoid clipping
    function postResize(){
      const h = Math.min(640, document.body.scrollHeight);
      parent.postMessage({ type: 'chatlify:resize', height: h }, '*');
    }
    postResize();
    const obs = new ResizeObserver(postResize);
    obs.observe(document.body);
    (async () => {
      try {
        const r = await fetch('/api/chat/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ projectId, origin, ts, token }) });
        const j = await r.json();
        sessionIdRef.current = j?.sessionId || '';
      } catch {}
    })();
    return () => obs.disconnect();
  }, []);

  async function sendMessage(){
    const text = inputRef.current?.value?.trim();
    if (!text) return;
    setMessages(prev => [...prev, { role: 'user', content: text }]);
    if (inputRef.current) inputRef.current.value = '';
    try {
      const res = await fetch('/api/chat/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, sessionId: sessionIdRef.current, message: text, domain: origin, ts, token })
      });
      const json = await res.json();
      const reply = json?.reply || 'Thanks! We will get back to you.';
      setMessages(prev => [...prev, { role: 'assistant', content: reply }]);
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, something went wrong.' }]);
    }
  }

  async function submitLead(){
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, sessionId: sessionIdRef.current, origin, ts, token, ...lead })
      });
      if (res.ok) {
        setLeadOpen(false);
        setMessages(prev => [...prev, { role: 'assistant', content: 'Thanks! A member of our team will reach out shortly.' }]);
      }
    } catch {}
  }

  return (
    <div style={{ fontFamily: 'Inter, ui-sans-serif, system-ui', background: '#0b0b0c', color: '#fff', padding: 12, minHeight: 520 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <div style={{ width: 8, height: 8, borderRadius: 999, background: '#10b981' }} />
        <span style={{ fontWeight: 600, fontSize: 14 }}>Chatlabz</span>
        <span style={{ opacity: .6, fontSize: 12 }}>Project: {projectId}</span>
        <button onClick={()=>setLeadOpen(v=>!v)} style={{ marginLeft: 'auto', background:'#0ea5e9', color:'#041014', borderRadius: 8, padding: '6px 10px', fontWeight:600, fontSize:12 }}>Leave details</button>
      </div>
      <div style={{ background: '#141416', borderRadius: 12, padding: 10, height: 420, overflow: 'auto', border: '1px solid #1f1f22' }}>
        {messages.map((m, i) => (
          <div key={i} style={{ marginBottom: 8, display: 'flex' }}>
            <div style={{
              marginLeft: m.role === 'assistant' ? 0 : 'auto',
              background: m.role === 'assistant' ? '#1f2937' : '#0ea5e9',
              color: m.role === 'assistant' ? '#fff' : '#041014',
              padding: '8px 10px', borderRadius: 10, maxWidth: '85%'
            }}>{m.content}</div>
          </div>
        ))}
      </div>
      {leadOpen && (
        <div style={{ background:'#141416', border:'1px solid #1f1f22', borderRadius:12, padding:10, marginTop:10 }}>
          <div style={{ display:'flex', gap:8, marginBottom:8 }}>
            <input value={lead.name} onChange={e=>setLead(l=>({...l, name:e.target.value}))} placeholder="Your name" style={{ flex:1, background:'#0f1012', border:'1px solid #1f1f22', borderRadius:8, padding:'8px 10px', color:'#fff' }} />
            <input value={lead.email} onChange={e=>setLead(l=>({...l, email:e.target.value}))} placeholder="Email" style={{ flex:1, background:'#0f1012', border:'1px solid #1f1f22', borderRadius:8, padding:'8px 10px', color:'#fff' }} />
          </div>
          <div style={{ display:'flex', gap:8, marginBottom:8 }}>
            <input value={lead.phone} onChange={e=>setLead(l=>({...l, phone:e.target.value}))} placeholder="Phone (optional)" style={{ flex:1, background:'#0f1012', border:'1px solid #1f1f22', borderRadius:8, padding:'8px 10px', color:'#fff' }} />
            <label style={{ display:'flex', alignItems:'center', gap:6, fontSize:12, color:'#cbd5e1' }}>
              <input type="checkbox" checked={lead.consent} onChange={e=>setLead(l=>({...l, consent:e.target.checked}))} /> I agree to be contacted
            </label>
          </div>
          <div style={{ display:'flex', gap:8, justifyContent:'flex-end' }}>
            <button onClick={()=>setLeadOpen(false)} style={{ background:'#1f2937', color:'#fff', borderRadius:8, padding:'8px 12px' }}>Cancel</button>
            <button onClick={submitLead} style={{ background:'#10b981', color:'#041014', borderRadius:8, padding:'8px 12px', fontWeight:600 }}>Submit</button>
          </div>
        </div>
      )}
      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
        <input ref={inputRef} placeholder="Type your message..." onKeyDown={(e) => { if (e.key === 'Enter') sendMessage(); }}
               style={{ flex: 1, background: '#141416', border: '1px solid #1f1f22', borderRadius: 10, padding: '10px 12px', color: '#f8fafc' }} />
        <button onClick={sendMessage} style={{ background: '#0ea5e9', color: '#041014', borderRadius: 10, padding: '10px 14px', fontWeight: 600 }}>Send</button>
      </div>
    </div>
  );
}


