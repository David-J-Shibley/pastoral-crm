import express from 'express'
import path from 'node:path'
import { Readable } from 'node:stream'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const PORT = Number(process.env.PORT) || 8000
const OLLAMA_ORIGIN = (process.env.OLLAMA_ORIGIN || 'http://127.0.0.1:11434').replace(
  /\/$/,
  '',
)
const DEFAULT_MODEL = process.env.OLLAMA_MODEL || 'llama3.2:latest'

function normalizeOllamaModelId(id: string): string {
  const t = id.trim()
  if (!t) return 'llama3.2:latest'
  if (t.includes(':')) return t
  return `${t}:latest`
}

function parseModelNames(data: unknown): string[] {
  if (!data || typeof data !== 'object') return []
  const models = (data as { models?: unknown }).models
  if (!Array.isArray(models)) return []
  return models
    .map((m) => {
      if (typeof m === 'string') return m
      if (m && typeof m === 'object') {
        const o = m as Record<string, unknown>
        const n = o.name ?? o.model
        return typeof n === 'string' ? n : ''
      }
      return ''
    })
    .filter(Boolean)
}

const app = express()
app.use(express.json({ limit: '4mb' }))

const DEFAULT_OLLAMA_CHAT_OPTIONS: Record<string, number> = {
  /** Shorter answers finish faster; raise via request body `options` if needed. */
  num_predict: 4096,
}

const ALLOWED_CHAT_OPTION_KEYS = new Set([
  'num_predict',
  'temperature',
  'top_p',
  'top_k',
  'num_ctx',
  'repeat_penalty',
  'num_gpu',
])

function mergeChatOptions(body: unknown): Record<string, number> {
  const out = { ...DEFAULT_OLLAMA_CHAT_OPTIONS }
  if (!body || typeof body !== 'object') return out
  const raw = (body as { options?: unknown }).options
  if (!raw || typeof raw !== 'object') return out
  for (const key of ALLOWED_CHAT_OPTION_KEYS) {
    if (!(key in raw)) continue
    const v = (raw as Record<string, unknown>)[key]
    if (typeof v === 'number' && Number.isFinite(v)) out[key] = v
  }
  return out
}

async function ollamaFetch(pathname: string, init?: RequestInit) {
  const method = init?.method ?? 'GET'
  const headers = new Headers(init?.headers)
  if (method !== 'GET' && method !== 'HEAD') {
    headers.set('Content-Type', 'application/json')
  }
  return fetch(`${OLLAMA_ORIGIN}${pathname}`, { ...init, headers })
}

app.get('/api/health', async (_req, res) => {
  try {
    const r = await ollamaFetch('/api/tags', { method: 'GET' })
    res.json({ ok: true, ollama: r.ok })
  } catch {
    res.json({ ok: true, ollama: false })
  }
})

app.get('/api/models', async (_req, res) => {
  try {
    const r = await ollamaFetch('/api/tags', { method: 'GET' })
    if (!r.ok) {
      res.status(502).json({ error: 'Ollama returned an error', status: r.status })
      return
    }
    const data = await r.json()
    const names = parseModelNames(data)
    res.json({ models: names })
  } catch (e) {
    res.status(502).json({
      error: e instanceof Error ? e.message : 'Cannot reach Ollama',
    })
  }
})

app.post('/api/chat', async (req, res) => {
  const rawModel = (req.body?.model as string) || DEFAULT_MODEL
  const model = normalizeOllamaModelId(rawModel)
  const messages = req.body?.messages as { role: string; content: string }[] | undefined
  const stream = Boolean(req.body?.stream)
  const options = mergeChatOptions(req.body)

  if (!messages?.length) {
    res.status(400).json({ error: 'Missing messages array' })
    return
  }

  try {
    if (stream) {
      const r = await ollamaFetch('/api/chat', {
        method: 'POST',
        body: JSON.stringify({
          model,
          messages,
          stream: true,
          options,
        }),
      })

      if (!r.ok) {
        const text = await r.text()
        let err = text
        try {
          err = JSON.parse(text).error ?? text
        } catch {
          /* keep text */
        }
        res.status(r.status === 404 ? 404 : 502).json({ error: err })
        return
      }

      if (!r.body) {
        res.status(502).json({ error: 'Empty response body from Ollama' })
        return
      }

      res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8')
      res.setHeader('Cache-Control', 'no-cache')
      res.flushHeaders?.()

      const nodeStream = Readable.fromWeb(r.body as import('stream/web').ReadableStream)
      nodeStream.on('error', (err) => {
        if (!res.headersSent) {
          res.status(502).json({ error: err.message })
          return
        }
        res.end()
      })
      nodeStream.pipe(res)
      return
    }

    const r = await ollamaFetch('/api/chat', {
      method: 'POST',
      body: JSON.stringify({
        model,
        messages,
        stream: false,
        options,
      }),
    })

    const text = await r.text()
    if (!r.ok) {
      let err = text
      try {
        err = JSON.parse(text).error ?? text
      } catch {
        /* keep text */
      }
      res.status(r.status === 404 ? 404 : 502).json({ error: err })
      return
    }

    const data = JSON.parse(text) as { message?: { content?: string } }
    const content = data.message?.content ?? ''
    res.json({ content, raw: data })
  } catch (e) {
    res.status(502).json({
      error: e instanceof Error ? e.message : 'Cannot reach Ollama',
    })
  }
})

const dist = path.join(__dirname, 'dist')
app.use(express.static(dist))

app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next()
  if (req.path.startsWith('/api')) return next()
  res.sendFile(path.join(dist, 'index.html'), (err) => {
    if (err) next(err)
  })
})

app.listen(PORT, () => {
  console.log(`Pastoral CRM server http://localhost:${PORT}`)
  console.log(`Ollama → ${OLLAMA_ORIGIN} (model default: ${DEFAULT_MODEL})`)
})
