import type { Contact } from '../types/contact'

const KEY = 'pastoral-crm-contacts-v1'

export function loadContacts(): Contact[] | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const data = JSON.parse(raw) as Contact[]
    if (!Array.isArray(data)) return null
    return data
  } catch {
    return null
  }
}

export function saveContacts(contacts: Contact[]) {
  localStorage.setItem(KEY, JSON.stringify(contacts))
}
