/**
 * Ollama expects an explicit tag. Names like "llama3.2" fail; "llama3.2:latest" works
 * after `ollama pull llama3.2`.
 */
export function normalizeOllamaModelId(id: string): string {
  const t = id.trim()
  if (!t) return 'llama3.2:latest'
  if (t.includes(':')) return t
  return `${t}:latest`
}

/** Pick a list entry that matches the user's choice, or the first installed model. */
export function resolveModelChoice(current: string, installed: string[]): string {
  if (installed.length === 0) return normalizeOllamaModelId(current)
  if (installed.includes(current)) return current
  const normalized = normalizeOllamaModelId(current)
  if (installed.includes(normalized)) return normalized
  const base = current.split(':')[0]?.trim()
  if (base) {
    const hit = installed.find((m) => m === base || m.startsWith(`${base}:`))
    if (hit) return hit
  }
  return installed[0]!
}
