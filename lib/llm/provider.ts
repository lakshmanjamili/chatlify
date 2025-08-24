type LLMInput = { system?: string; prompt: string; documents?: { title?: string; content: string }[] };

export async function generateLLM({ system, prompt, documents }: LLMInput): Promise<string> {
  const docContext = (documents && documents.length)
    ? `\n\nContext from knowledge base:\n${documents.slice(0, 6).map((d, i) => `[#${i+1}] ${d.title || 'Doc'}\n${(d.content||'').slice(0, 2000)}`).join('\n\n')}`
    : ''

  // OpenRouter first
  const openrouterKey = process.env.OPENROUTER_API_KEY
  const openrouterModel = process.env.OPENROUTER_MODEL || 'openai/gpt-4o-mini'
  try {
    if (openrouterKey) {
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3010'
      const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${openrouterKey}`,
          'HTTP-Referer': appUrl,
          'X-Title': 'Chatlify'
        },
        body: JSON.stringify({
          model: openrouterModel,
          messages: [
            system ? { role: 'system', content: system } : undefined,
            { role: 'user', content: prompt + docContext },
          ].filter(Boolean),
          temperature: 0.4,
        }),
      })
      if (res.ok) {
        const json = await res.json()
        return json.choices?.[0]?.message?.content?.trim() || 'How can I help?'
      }
    }
  } catch {}

  // OpenAI fallback
  const openaiKey = process.env.OPENAI_API_KEY
  const openaiModel = process.env.OPENAI_MODEL || 'gpt-4o-mini'
  if (openaiKey) {
    try {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openaiKey}` },
        body: JSON.stringify({
          model: openaiModel,
          messages: [
            system ? { role: 'system', content: system } : undefined,
            { role: 'user', content: prompt + docContext },
          ].filter(Boolean),
          temperature: 0.4,
        }),
      })
      if (res.ok) {
        const json = await res.json()
        return json.choices?.[0]?.message?.content?.trim() || 'How can I help?'
      }
    } catch {}
  }

  // Fallback canned
  return 'Thanks! Our team will reach out shortly.'
}


