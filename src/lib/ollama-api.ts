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
    body: JSON.stringify({ model, messages, stream: false }),
  })
  const data = (await r.json().catch(() => ({}))) as { content?: string; error?: string }
  if (!r.ok) {
    throw new Error(data.error ?? `Chat failed (${r.status})`)
  }
  return data.content ?? ''
}

export type ChatStreamHandlers = {
  onDelta: (text: string) => void
  signal?: AbortSignal
}

/**
 * Streams assistant tokens from Ollama via POST /api/chat (NDJSON), same format Ollama uses.
 */
export async function chatStream(
  messages: ChatMessage[],
  model: string,
  handlers: ChatStreamHandlers,
): Promise<void> {
  const r = await fetch(CHAT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, messages, stream: true }),
    signal: handlers.signal,
  })

  if (!r.ok) {
    const data = (await r.json().catch(() => ({}))) as { error?: string }
    throw new Error(data.error ?? `Chat failed (${r.status})`)
  }

  const reader = r.body?.getReader()
  if (!reader) {
    throw new Error('No response body')
  }

  const dec = new TextDecoder()
  let buf = ''

  const handleLine = (trimmed: string): boolean => {
    if (!trimmed) return false
    let obj: Record<string, unknown>
    try {
      obj = JSON.parse(trimmed) as Record<string, unknown>
    } catch {
      return false
    }
    if (typeof obj.error === 'string' && obj.error) {
      throw new Error(obj.error)
    }
    if (obj.done === true) {
      return true
    }
    const msg = obj.message as { content?: string } | undefined
    const delta = msg?.content
    if (delta) handlers.onDelta(delta)
    return false
  }

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buf += dec.decode(value, { stream: true })
      const lines = buf.split('\n')
      buf = lines.pop() ?? ''
      for (const line of lines) {
        if (handleLine(line.trim()) === true) return
      }
    }
    buf += dec.decode()
    if (handleLine(buf.trim()) === true) return
  } finally {
    reader.releaseLock()
  }
}
