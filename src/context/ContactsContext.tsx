/* eslint-disable react-refresh/only-export-components -- Provider + useContacts hook */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Contact, SortKey } from '../types/contact'
import { loadContacts, saveContacts } from '../lib/storage'
import { contactsToCsv, downloadCsv, parseContactsCsv } from '../lib/csv'
import { contactPriority } from '../lib/insights'

type ViewMode = 'table' | 'grid'

interface ContactsContextValue {
  contacts: Contact[]
  selectedId: string | null
  setSelectedId: (id: string | null) => void
  /** Checkbox selection: whose records are emphasized for the AI assistant. */
  assistantTargetIds: string[]
  toggleAssistantTarget: (id: string) => void
  setAssistantTargets: (ids: string[]) => void
  clearAssistantTargets: () => void
  selectAllAssistantTargetsVisible: () => void
  search: string
  setSearch: (s: string) => void
  outreachFilter: string
  setOutreachFilter: (s: string) => void
  priorityFilter: 'all' | 'high' | 'medium' | 'low'
  setPriorityFilter: (p: 'all' | 'high' | 'medium' | 'low') => void
  showEmpty: boolean
  setShowEmpty: (v: boolean) => void
  viewMode: ViewMode
  setViewMode: (m: ViewMode) => void
  sortKey: SortKey
  sortDir: 'asc' | 'desc'
  toggleSort: (k: SortKey) => void
  updateContact: (id: string, patch: Partial<Contact>) => void
  deleteContact: (id: string) => void
  addContact: () => void
  importFromText: (text: string, mode: 'replace' | 'merge') => boolean
  exportCsv: () => void
  loadSampleCsv: () => Promise<boolean>
  filteredContacts: Contact[]
  outreachOptions: string[]
  importError: string | null
  setImportError: (e: string | null) => void
}

const ContactsContext = createContext<ContactsContextValue | null>(null)

function sortContacts(list: Contact[], key: SortKey, dir: 'asc' | 'desc') {
  const mul = dir === 'asc' ? 1 : -1
  return [...list].sort((a, b) => {
    const va = (a[key] ?? '').toString().toLowerCase()
    const vb = (b[key] ?? '').toString().toLowerCase()
    if (va < vb) return -1 * mul
    if (va > vb) return 1 * mul
    return 0
  })
}

export function ContactsProvider({ children }: { children: ReactNode }) {
  const [contacts, setContacts] = useState<Contact[]>(() => loadContacts() ?? [])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [assistantTargetIds, setAssistantTargetIds] = useState<string[]>([])
  const [search, setSearch] = useState('')
  const [outreachFilter, setOutreachFilter] = useState('')
  const [priorityFilter, setPriorityFilter] = useState<
    'all' | 'high' | 'medium' | 'low'
  >('all')
  const [showEmpty, setShowEmpty] = useState(false)
  const [viewMode, setViewMode] = useState<ViewMode>('table')
  const [sortKey, setSortKey] = useState<SortKey>('name')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const [importError, setImportError] = useState<string | null>(null)

  useEffect(() => {
    saveContacts(contacts)
  }, [contacts])

  useEffect(() => {
    const valid = new Set(contacts.map((c) => c.id))
    setAssistantTargetIds((prev) => prev.filter((id) => valid.has(id)))
  }, [contacts])

  const outreachOptions = useMemo(() => {
    const s = new Set<string>()
    for (const c of contacts) {
      const v = c.outreachBy.trim()
      if (v) s.add(v)
    }
    return [...s].sort((a, b) => a.localeCompare(b))
  }, [contacts])

  const filteredContacts = useMemo(() => {
    let list = contacts
    const q = search.trim().toLowerCase()
    if (q) {
      list = list.filter((c) => {
        const blob = [
          c.name,
          c.spouseChild,
          c.phone,
          c.address,
          c.notes,
          c.outreachBy,
          c.nextCallVisit,
          c.tags.join(' '),
        ]
          .join(' ')
          .toLowerCase()
        return blob.includes(q)
      })
    }
    if (outreachFilter) {
      list = list.filter(
        (c) => c.outreachBy.trim().toLowerCase() === outreachFilter.toLowerCase(),
      )
    }
    if (priorityFilter !== 'all') {
      list = list.filter((c) => contactPriority(c) === priorityFilter)
    }
    if (!showEmpty) {
      list = list.filter(
        (c) =>
          c.name.trim() ||
          c.phone.trim() ||
          c.notes.trim() ||
          c.outreachBy.trim(),
      )
    }
    return sortContacts(list, sortKey, sortDir)
  }, [
    contacts,
    search,
    outreachFilter,
    priorityFilter,
    showEmpty,
    sortKey,
    sortDir,
  ])

  const toggleSort = useCallback((k: SortKey) => {
    setSortKey((prev) => {
      if (prev === k) {
        setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
        return prev
      }
      setSortDir('asc')
      return k
    })
  }, [])

  const updateContact = useCallback((id: string, patch: Partial<Contact>) => {
    const t = new Date().toISOString()
    setContacts((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...patch, updatedAt: t } : c)),
    )
  }, [])

  const toggleAssistantTarget = useCallback((id: string) => {
    setAssistantTargetIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }, [])

  const setAssistantTargets = useCallback((ids: string[]) => {
    setAssistantTargetIds([...new Set(ids)])
  }, [])

  const clearAssistantTargets = useCallback(() => {
    setAssistantTargetIds([])
  }, [])

  const selectAllAssistantTargetsVisible = useCallback(() => {
    setAssistantTargetIds(filteredContacts.map((c) => c.id))
  }, [filteredContacts])

  const deleteContact = useCallback((id: string) => {
    setContacts((prev) => prev.filter((c) => c.id !== id))
    setSelectedId((cur) => (cur === id ? null : cur))
    setAssistantTargetIds((prev) => prev.filter((x) => x !== id))
  }, [])

  const addContact = useCallback(() => {
    const t = new Date().toISOString()
    const c: Contact = {
      id: crypto.randomUUID(),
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
    setContacts((prev) => [c, ...prev])
    setSelectedId(c.id)
  }, [])

  const importFromText = useCallback((text: string, mode: 'replace' | 'merge') => {
    setImportError(null)
    try {
      const parsed = parseContactsCsv(text)
      if (mode === 'replace') {
        setContacts(parsed)
        setSelectedId(parsed[0]?.id ?? null)
        setAssistantTargetIds([])
      } else {
        setContacts((prev) => [...parsed, ...prev])
      }
      return true
    } catch (e) {
      setImportError(e instanceof Error ? e.message : 'Could not parse CSV')
      return false
    }
  }, [])

  const exportCsv = useCallback(() => {
    const csv = contactsToCsv(contacts)
    const stamp = new Date().toISOString().slice(0, 10)
    downloadCsv(`outreach-export-${stamp}.csv`, csv)
  }, [contacts])

  const loadSampleCsv = useCallback(async () => {
    setImportError(null)
    try {
      const res = await fetch('/sample-outreach.csv')
      if (!res.ok) throw new Error('Sample file not found')
      const text = await res.text()
      return importFromText(text, 'replace')
    } catch (e) {
      setImportError(e instanceof Error ? e.message : 'Failed to load sample')
      return false
    }
  }, [importFromText])

  const value = useMemo(
    () => ({
      contacts,
      selectedId,
      setSelectedId,
      assistantTargetIds,
      toggleAssistantTarget,
      setAssistantTargets,
      clearAssistantTargets,
      selectAllAssistantTargetsVisible,
      search,
      setSearch,
      outreachFilter,
      setOutreachFilter,
      priorityFilter,
      setPriorityFilter,
      showEmpty,
      setShowEmpty,
      viewMode,
      setViewMode,
      sortKey,
      sortDir,
      toggleSort,
      updateContact,
      deleteContact,
      addContact,
      importFromText,
      exportCsv,
      loadSampleCsv,
      filteredContacts,
      outreachOptions,
      importError,
      setImportError,
    }),
    [
      contacts,
      selectedId,
      assistantTargetIds,
      toggleAssistantTarget,
      setAssistantTargets,
      clearAssistantTargets,
      selectAllAssistantTargetsVisible,
      search,
      outreachFilter,
      priorityFilter,
      showEmpty,
      viewMode,
      sortKey,
      sortDir,
      toggleSort,
      updateContact,
      deleteContact,
      addContact,
      importFromText,
      exportCsv,
      loadSampleCsv,
      filteredContacts,
      outreachOptions,
      importError,
    ],
  )

  return (
    <ContactsContext.Provider value={value}>{children}</ContactsContext.Provider>
  )
}

export function useContacts() {
  const ctx = useContext(ContactsContext)
  if (!ctx) throw new Error('useContacts must be used within ContactsProvider')
  return ctx
}
