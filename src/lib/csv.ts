import Papa from 'papaparse'
import type { Contact } from '../types/contact'
import { EXPORT_HEADERS } from '../types/contact'

const ALIASES: [string, keyof Omit<Contact, 'id' | 'starred' | 'tags' | 'createdAt' | 'updatedAt'>][] =
  [
    ['name', 'name'],
    ['spouse/child', 'spouseChild'],
    ['spousechild', 'spouseChild'],
    ['phone', 'phone'],
    ['address', 'address'],
    ['last contact', 'lastContact'],
    ['lastcontact', 'lastContact'],
    ['outreach by', 'outreachBy'],
    ['outreachby', 'outreachBy'],
    ['birthdate', 'birthdate'],
    ['last update entered', 'lastUpdateEntered'],
    ['lastupdate entered', 'lastUpdateEntered'],
    ['lastupdateentered', 'lastUpdateEntered'],
    ['next call/visit', 'nextCallVisit'],
    ['next call visit', 'nextCallVisit'],
    ['nextcallvisit', 'nextCallVisit'],
    ['notes', 'notes'],
  ]

function normHeader(h: string) {
  return h.trim().toLowerCase().replace(/\s+/g, ' ')
}

function mapHeader(h: string): keyof Omit<Contact, 'id' | 'starred' | 'tags' | 'createdAt' | 'updatedAt'> | null {
  const key = normHeader(h)
  for (const [alias, field] of ALIASES) {
    if (alias === key) return field
  }
  return null
}

function nowIso() {
  return new Date().toISOString()
}

export function rowToContact(
  row: Record<string, string>,
  id?: string,
): Contact {
  const t = nowIso()
  const base: Omit<Contact, 'id'> = {
    name: '',
    spouseChild: '',
    phone: '',
    address: '',
    lastContact: '',
    outreachBy: '',
    birthdate: '',
    lastUpdateEntered: '',
    nextCallVisit: '',
    notes: '',
    starred: false,
    tags: [],
    createdAt: t,
    updatedAt: t,
  }

  for (const [rawKey, val] of Object.entries(row)) {
    const field = mapHeader(rawKey)
    if (!field) {
      if (normHeader(rawKey) === 'starred') {
        const v = String(val ?? '').toLowerCase()
        base.starred = v === 'true' || v === 'yes' || v === '1'
      }
      if (normHeader(rawKey) === 'tags') {
        base.tags = String(val ?? '')
          .split(/[,;|]/)
          .map((s) => s.trim())
          .filter(Boolean)
      }
      continue
    }
    base[field] = String(val ?? '').trim()
  }

  return {
    ...base,
    id: id ?? crypto.randomUUID(),
  }
}

export function parseContactsCsv(text: string): Contact[] {
  const parsed = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (h) => h,
  })

  if (parsed.errors.length) {
    const fatal = parsed.errors.find((e) => e.type === 'Quotes' || e.type === 'FieldMismatch')
    if (fatal) throw new Error(fatal.message)
  }

  const rows = parsed.data.filter((r) =>
    Object.values(r).some((v) => String(v ?? '').trim() !== ''),
  )

  return rows.map((r) => rowToContact(r))
}

export function contactsToCsv(contacts: Contact[]): string {
  const rows = contacts.map((c) => ({
    Name: c.name,
    'spouse/child': c.spouseChild,
    Phone: c.phone,
    address: c.address,
    'Last contact': c.lastContact,
    'Outreach by': c.outreachBy,
    birthdate: c.birthdate,
    'Last update entered': c.lastUpdateEntered,
    'Next call/visit': c.nextCallVisit,
    Notes: c.notes,
    Starred: c.starred ? 'yes' : '',
    Tags: c.tags.join('; '),
  }))

  return Papa.unparse(rows, {
    columns: [...EXPORT_HEADERS],
    header: true,
  })
}

export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
