const CHAT = '/api/chat'
const MODELS = '/api/models'
const HEALTH = '/api/health'

export async function getOllamaHealth(): Promise<{ ok: boolean; ollama: boolean }> {
  const r = await fetch(HEALTH)
  if (!r.ok) return { ok: false, ollama: false }
  return r.json()
}

export async function listModels(): Promise<string[]> {
  const r = await fetch(MODELS)
  if (!r.ok) {
    const err = (await r.json().catch(() => ({}))) as { error?: string }
    throw new Error(err.error ?? `Models request failed (${r.status})`)
  }
  const data = (await r.json()) as { models?: string[] }
  return data.models ?? []
}

export type ChatMessage = { role: 'user' | 'assistant' | 'system'; content: string }

export async function chat(messages: ChatMessage[], model: string): Promise<string> {
  const r = await fetch(CHAT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, messages }),
  })
  const data = (await r.json().catch(() => ({}))) as { content?: string; error?: string }
  if (!r.ok) {
    throw new Error(data.error ?? `Chat failed (${r.status})`)
  }
  return data.content ?? ''
}
