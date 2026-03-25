import type { Contact } from '../types/contact'

function isSparseRecord(c: Contact): boolean {
  return !(
    c.name.trim() ||
    c.phone.trim() ||
    c.notes.trim() ||
    c.outreachBy.trim() ||
    c.address.trim() ||
    c.nextCallVisit.trim()
  )
}

function formatContactRecord(
  c: Contact,
  ordinal: number | null,
  maxNotesChars: number,
): string {
  const lines: string[] = [
    ordinal != null ? `### Record ${ordinal}` : '### Selected record',
  ]
  const push = (label: string, val: string) => {
    const t = val.trim()
    if (t) lines.push(`${label}: ${t}`)
  }
  push('Name', c.name)
  push('Spouse/child', c.spouseChild)
  push('Phone', c.phone)
  push('Address', c.address)
  push('Last contact', c.lastContact)
  push('Outreach by', c.outreachBy)
  push('Birthdate', c.birthdate)
  push('Last update entered', c.lastUpdateEntered)
  push('Next call/visit', c.nextCallVisit)
  if (c.starred) lines.push('Starred: yes')
  if (c.tags.length) lines.push(`Tags: ${c.tags.join('; ')}`)

  const raw = c.notes.trim()
  if (raw) {
    let body = raw
    if (body.length > maxNotesChars) {
      body = `${body.slice(0, maxNotesChars)}\n[… notes truncated for this record …]`
    }
    lines.push('Notes:', body)
  }
  return lines.join('\n')
}

export type CrmLlmFormatOptions = {
  /** Hard cap on the whole CRM block (characters). */
  maxTotalChars?: number
  /** Max characters of notes per contact before truncation. */
  maxNotesPerContact?: number
  /** Omit rows with almost no data. */
  skipSparseRows?: boolean
}

/**
 * Full CRM snapshot for LLM system prompts. Size-limited to stay within typical context windows.
 */
export function formatContactsForLlm(
  contacts: Contact[],
  opts: CrmLlmFormatOptions = {},
): string {
  const maxTotal = opts.maxTotalChars ?? 120_000
  const maxNotes = opts.maxNotesPerContact ?? 4_000
  const skipSparse = opts.skipSparseRows ?? true

  const list = skipSparse ? contacts.filter((c) => !isSparseRecord(c)) : [...contacts]

  const header = [
    '## Pastoral outreach CRM (authoritative data)',
    `Total rows in app: ${contacts.length}. Included below: ${list.length} non-empty record(s).`,
    'Each person may appear once. Prefer this over assumptions.',
    '',
  ].join('\n')

  const parts: string[] = [header]
  let used = parts.join('\n').length
  let truncatedAfter = 0

  for (let i = 0; i < list.length; i++) {
    const block = formatContactRecord(list[i]!, i + 1, maxNotes)
    const chunk = `${block}\n---\n`
    if (used + chunk.length > maxTotal) {
      truncatedAfter = list.length - i
      parts.push(
        `[… ${truncatedAfter} further record(s) omitted — CRM context size limit (${maxTotal} chars) …]`,
      )
      parts.push(
        'If the user asks about someone missing here, say the snapshot may be truncated and suggest they search or filter in the app.',
      )
      break
    }
    parts.push(chunk)
    used += chunk.length
  }

  if (list.length === 0) {
    return `${header}\n(No contacts with data loaded. Import a CSV or add records in the app.)`
  }

  return parts.join('\n')
}

/** Extra emphasis for the row currently open in the detail drawer (longer notes). */
export function formatSelectedContactFocus(
  selected: Contact | null,
  maxNotesChars = 16_000,
): string {
  if (!selected) return ''
  return [
    '## Detail drawer (editing this person)',
    'The user has this record open on the right; notes here may be longer than in the main CRM list.',
    '',
    formatContactRecord(selected, null, maxNotesChars),
  ].join('\n')
}

/**
 * Contacts checked for the assistant — emphasized in addition to the full CRM dump.
 */
export function formatAssistantTargetContacts(
  targets: Contact[],
  opts?: { maxTotalChars?: number; maxNotesPerContact?: number },
): string {
  const maxTotal = opts?.maxTotalChars ?? 80_000
  const maxNotes = opts?.maxNotesPerContact ?? 12_000
  if (targets.length === 0) return ''

  const header = [
    `## Checked for assistant (${targets.length} people)`,
    'Prioritize these when the question applies to them. Their rows also appear in the full CRM list above.',
    '',
  ].join('\n')

  const parts: string[] = [header]
  let used = parts.join('\n').length

  for (let i = 0; i < targets.length; i++) {
    const block = formatContactRecord(targets[i]!, i + 1, maxNotes)
    const chunk = `${block}\n---\n`
    if (used + chunk.length > maxTotal) {
      parts.push(
        `[… ${targets.length - i} more checked record(s) omitted — emphasis block size limit (${maxTotal} chars) …]`,
      )
      break
    }
    parts.push(chunk)
    used += chunk.length
  }

  return parts.join('\n')
}
