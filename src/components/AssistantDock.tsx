import { Loader2, MessageCircle, Send, Sparkles, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Contact } from '../types/contact'
import { useContacts } from '../context/ContactsContext'
import { chat, getOllamaHealth, listModels, type ChatMessage } from '../lib/ollama-api'
import {
  formatAssistantTargetContacts,
  formatContactsForLlm,
  formatSelectedContactFocus,
} from '../lib/crm-llm-context'
import { normalizeOllamaModelId, resolveModelChoice } from '../lib/ollama-model'
import { cn } from '../lib/utils'

const initialModel = normalizeOllamaModelId(
  typeof import.meta.env.VITE_OLLAMA_MODEL === 'string'
    ? import.meta.env.VITE_OLLAMA_MODEL
    : 'llama3.2',
)

export function AssistantDock() {
  const { selectedId, contacts, assistantTargetIds } = useContacts()
  const [open, setOpen] = useState(false)
  const [model, setModel] = useState(initialModel)
  const [models, setModels] = useState<string[]>([])
  const [ollamaUp, setOllamaUp] = useState<boolean | null>(null)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; content: string }[]>(
    [],
  )
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const selected = contacts.find((c) => c.id === selectedId) ?? null

  /** Rebuilt whenever the panel opens or contacts change while open. */
  const crmSnapshot = useMemo(() => {
    if (!open) return ''
    return formatContactsForLlm(contacts)
  }, [open, contacts])

  const modelOptions = useMemo(() => {
    const s = new Set(models)
    s.add(normalizeOllamaModelId(model))
    return [...s].sort((a, b) => a.localeCompare(b))
  }, [models, model])

  const refreshModels = useCallback(async () => {
    setError(null)
    try {
      const health = await getOllamaHealth()
      setOllamaUp(health.ollama)
      if (!health.ollama) {
        setModels([])
        return
      }
      const list = await listModels()
      setModels(list)
      setModel((current) => resolveModelChoice(current, list))
    } catch (e) {
      setOllamaUp(false)
      setModels([])
      setError(e instanceof Error ? e.message : 'Could not reach assistant API')
    }
  }, [])

  useEffect(() => {
    if (!open) return
    void refreshModels()
  }, [open, refreshModels])

  async function send() {
    const text = input.trim()
    if (!text || loading) return
    setInput('')
    setError(null)

    const targetsOrdered = assistantTargetIds
      .map((id) => contacts.find((c) => c.id === id))
      .filter((c): c is Contact => c != null)
    const targetSet = new Set(assistantTargetIds)
    const checkedBlock = formatAssistantTargetContacts(targetsOrdered)
    const drawerOnly =
      selected && !targetSet.has(selected.id) ? formatSelectedContactFocus(selected) : ''
    const emphasis =
      checkedBlock && drawerOnly
        ? `${checkedBlock}\n\n${drawerOnly}`
        : checkedBlock || drawerOnly || ''
    const emphasisSection =
      emphasis ||
      '(No rows checked for the assistant. Use checkboxes or “Select all visible” in the toolbar; optionally open a person’s detail panel for extra emphasis if they are not checked.)'

    const system =
      [
        'You are a helpful assistant for pastoral care coordinators.',
        'Use the CRM data below as ground truth. If something is missing, say so.',
        'Suggest practical follow-ups, prayers, and sensitivity; do not give medical or legal advice.',
        '',
        crmSnapshot,
        '',
        emphasisSection,
      ].join('\n')

    const nextMessages: ChatMessage[] = [
      { role: 'system', content: system },
      ...messages.map((m) => ({ role: m.role, content: m.content })),
      { role: 'user', content: text },
    ]

    setMessages((m) => [...m, { role: 'user', content: text }])
    setLoading(true)
    try {
      const reply = await chat(nextMessages, normalizeOllamaModelId(model))
      setMessages((m) => [...m, { role: 'assistant', content: reply }])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Request failed')
      setMessages((m) => m.slice(0, -1))
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          'fixed bottom-6 left-6 z-[80] flex items-center gap-2 rounded-full px-5 py-3',
          'bg-linear-to-r from-[#2d5a4a] to-[#1a3d32] text-sm font-semibold text-white shadow-xl',
          'ring-2 ring-[#c9a227]/30 transition hover:brightness-110',
        )}
      >
        <span className="relative inline-flex">
          <Sparkles className="size-4 text-[#c9a227]" strokeWidth={2} />
          {assistantTargetIds.length > 0 && (
            <span className="absolute -right-2 -top-2 flex min-w-5 justify-center rounded-full bg-[#c9a227] px-1 text-[10px] font-bold leading-5 text-[#0f1419]">
              {assistantTargetIds.length > 99 ? '99+' : assistantTargetIds.length}
            </span>
          )}
        </span>
        Assistant
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-label="Close assistant"
            className="fixed inset-0 z-[70] bg-black/40 backdrop-blur-[1px]"
            onClick={() => setOpen(false)}
          />
          <div
            className={cn(
              'glass-strong fixed bottom-6 left-6 z-[80] flex max-h-[min(640px,calc(100vh-5rem))] w-[min(440px,calc(100vw-2rem))] flex-col rounded-2xl shadow-2xl',
              'border border-white/12',
            )}
          >
            <header className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
              <div className="flex items-center gap-2 min-w-0">
                <MessageCircle className="size-5 shrink-0 text-[#c9a227]" strokeWidth={1.75} />
                <div className="min-w-0">
                  <h2 className="font-display truncate text-base font-semibold text-white">
                    Pastoral assistant
                  </h2>
                  <p className="line-clamp-2 text-xs text-white/45">
                    {contacts.length === 0
                      ? 'No CRM data — import a list first'
                      : [
                          `Full list: ${contacts.length} in context`,
                          assistantTargetIds.length > 0 &&
                            `${assistantTargetIds.length} checked for emphasis`,
                          selected &&
                            `Detail open: ${selected.name || 'Unnamed'}${assistantTargetIds.includes(selected.id) ? ' (also checked)' : ''}`,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-2 text-white/45 hover:bg-white/10 hover:text-white"
                aria-label="Close"
              >
                <X className="size-5" />
              </button>
            </header>

            <div className="flex flex-col gap-2 border-b border-white/10 px-4 py-2">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={modelOptions.includes(model) ? model : modelOptions[0]}
                  onChange={(e) => setModel(e.target.value)}
                  className="max-w-[min(220px,100%)] flex-1 rounded-lg border border-white/12 bg-black/40 px-2 py-1.5 text-xs text-white"
                >
                  {modelOptions.map((m) => (
                    <option key={m} value={m}>
                      {m}
                      {models.length === 0 && m === normalizeOllamaModelId(model)
                        ? ' — not listed; run ollama pull if chat fails'
                        : ''}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => void refreshModels()}
                  className="rounded-lg bg-white/10 px-2 py-1.5 text-xs text-white/80 hover:bg-white/15"
                >
                  Refresh models
                </button>
                {ollamaUp === false && (
                  <span className="text-xs text-amber-200/90">Ollama offline</span>
                )}
                {ollamaUp === true && models.length > 0 && (
                  <span className="text-xs text-emerald-300/90">{models.length} model(s)</span>
                )}
                {ollamaUp === true && models.length === 0 && (
                  <span className="text-xs text-amber-100/90">
                    No models installed — run <code className="text-white/80">ollama pull llama3.2</code>
                  </span>
                )}
              </div>
            </div>

            <div className="scroll-thin flex-1 space-y-3 overflow-y-auto p-4">
              {messages.length === 0 && (
                <p className="text-sm leading-relaxed text-white/50">
                  The full list is in context while this panel is open. Use checkboxes (or “Select all
                  visible”) to tell the assistant who to emphasize. Click a row to open the detail
                  drawer on the right — it stays above the list; the assistant button stays on the left.
                </p>
              )}
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={cn(
                    'rounded-xl px-3 py-2 text-sm leading-relaxed',
                    m.role === 'user'
                      ? 'ml-4 bg-[#c9a227]/15 text-white/95'
                      : 'mr-4 bg-white/6 text-white/85',
                  )}
                >
                  {m.content}
                </div>
              ))}
              {loading && (
                <div className="flex items-center gap-2 text-sm text-white/45">
                  <Loader2 className="size-4 animate-spin" />
                  Thinking…
                </div>
              )}
              {error && (
                <p className="rounded-lg bg-red-500/15 px-3 py-2 text-sm text-red-200">{error}</p>
              )}
            </div>

            <footer className="border-t border-white/10 p-3">
              <div className="flex gap-2">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      void send()
                    }
                  }}
                  rows={2}
                  placeholder="Message… (Enter to send, Shift+Enter for newline)"
                  className={cn(
                    'min-h-[52px] flex-1 resize-none rounded-xl border border-white/12 bg-black/35 px-3 py-2',
                    'text-sm text-white placeholder:text-white/30',
                    'outline-none focus:border-[#c9a227]/45 focus:ring-2 focus:ring-[#c9a227]/20',
                  )}
                />
                <button
                  type="button"
                  disabled={loading || !input.trim()}
                  onClick={() => void send()}
                  className={cn(
                    'self-end rounded-xl bg-[#c9a227] p-3 text-[#0f1419] transition',
                    'disabled:opacity-40 disabled:pointer-events-none hover:brightness-105',
                  )}
                  aria-label="Send"
                >
                  <Send className="size-5" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMessages([])
                  setError(null)
                }}
                className="mt-2 text-xs text-white/40 hover:text-white/65"
              >
                Clear conversation
              </button>
            </footer>
          </div>
        </>
      )}
    </>
  )
}
