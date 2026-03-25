import type { Contact } from '../types/contact'

const HEALTH = new Set([
  'dementia',
  'alzheimer',
  'cancer',
  'diabetes',
  'hospice',
  'wheelchair',
  'fall risk',
  'hospital',
  'dialysis',
  'depression',
  'mobility',
])

const CARE = new Set([
  'caregiver',
  'memory care',
  'board and care',
  'nursing home',
  'respite',
])

export function noteSignals(notes: string) {
  const n = notes.toLowerCase()
  const flags: string[] = []
  for (const w of HEALTH) if (n.includes(w)) flags.push(w)
  for (const w of CARE) if (n.includes(w)) flags.push(w)
  return [...new Set(flags)].slice(0, 6)
}

export function contactPriority(contact: Contact): 'high' | 'medium' | 'low' {
  const n = `${contact.notes} ${contact.nextCallVisit}`.toLowerCase()
  if (
    /\burgent\b|\bhospital\b|\bcritical\b|\bemergency\b|\brecent death\b|\bpassed\b|\bdied\b/.test(
      n,
    )
  )
    return 'high'
  if (contact.nextCallVisit.trim() || contact.starred) return 'medium'
  if (!contact.name.trim() && !contact.notes.trim()) return 'low'
  return 'medium'
}
