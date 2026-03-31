import { ArrowDown, ArrowUp, Star } from 'lucide-react'
import { useEffect, useMemo, useRef } from 'react'
import type { Contact, SortKey } from '../types/contact'
import { useContacts } from '../context/ContactsContext'
import { contactPriority, noteSignals } from '../lib/insights'
import { cn } from '../lib/utils'

const COLS: { key: SortKey | 'phone' | 'next'; label: string; sort?: SortKey }[] = [
  { key: 'name', label: 'Name', sort: 'name' },
  { key: 'phone', label: 'Phone' },
  { key: 'outreachBy', label: 'Outreach', sort: 'outreachBy' },
  { key: 'next', label: 'Next step', sort: 'nextCallVisit' },
  { key: 'lastUpdateEntered', label: 'Updated', sort: 'lastUpdateEntered' },
]

function PriorityPill({ level }: { level: 'high' | 'medium' | 'low' }) {
  const styles = {
    high: 'bg-amber-500/20 text-amber-100 ring-amber-400/30',
    medium: 'bg-white/10 text-white/85 ring-white/15',
    low: 'bg-white/5 text-fg-subtle ring-white/10',
  }
  return (
    <span
      className={cn(
        'inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ring-1',
        styles[level],
      )}
      title={`Priority: ${level}`}
    >
      <span className="sr-only">Priority: </span>
      {level}
    </span>
  )
}

export function ContactTable() {
  const {
    contacts,
    filteredContacts,
    selectedId,
    setSelectedId,
    assistantTargetIds,
    setAssistantTargets,
    toggleAssistantTarget,
    sortKey,
    sortDir,
    toggleSort,
    updateContact,
  } = useContacts()

  const headerCheckRef = useRef<HTMLInputElement>(null)
  const visibleIds = useMemo(() => filteredContacts.map((c) => c.id), [filteredContacts])
  const visibleSet = useMemo(() => new Set(visibleIds), [visibleIds])
  const allAssistantSelected =
    visibleIds.length > 0 && visibleIds.every((id) => assistantTargetIds.includes(id))
  const someAssistantSelected =
    visibleIds.some((id) => assistantTargetIds.includes(id)) && !allAssistantSelected

  useEffect(() => {
    const el = headerCheckRef.current
    if (el) el.indeterminate = someAssistantSelected
  }, [someAssistantSelected])

  if (contacts.length === 0) {
    return (
      <div className="glass-strong rounded-2xl px-6 py-20 text-center">
        <p className="font-display text-lg text-white">No outreach list yet</p>
        <p className="mx-auto mt-2 max-w-md text-sm text-fg-muted">
          Use <strong className="text-white/70">Import CSV</strong> with your spreadsheet, or load the bundled sample to explore the app. Everything stays in this browser until you export.
        </p>
      </div>
    )
  }

  return (
    <div className="glass-strong overflow-hidden rounded-2xl">
      <div className="scroll-thin overflow-x-auto">
        <table className="w-full min-w-[920px] border-collapse text-left text-sm">
          <caption className="sr-only">
            Outreach contacts. Open a row with Enter or Space to edit details. Use the first column to
            include people in the AI assistant context.
          </caption>
          <thead>
            <tr className="border-b border-white/10 bg-black/30">
              <th scope="col" className="w-9 px-2 py-3">
                <span className="sr-only">Include for assistant</span>
                <input
                  ref={headerCheckRef}
                  type="checkbox"
                  checked={allAssistantSelected}
                  onChange={() => {
                    if (allAssistantSelected) {
                      setAssistantTargets(assistantTargetIds.filter((id) => !visibleSet.has(id)))
                    } else {
                      setAssistantTargets([...new Set([...assistantTargetIds, ...visibleIds])])
                    }
                  }}
                  className="size-3.5 rounded border-white/30 accent-[#c9a227]"
                  aria-label="Select all visible rows for assistant"
                />
              </th>
              <th scope="col" className="w-10 px-2 py-3">
                <span className="sr-only">Starred</span>
              </th>
              {COLS.map((c) => (
                <th key={c.label} scope="col" className="px-3 py-3 font-medium text-fg-dim">
                  {c.sort ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(c.sort!)}
                      className="inline-flex items-center gap-1 text-white/70 transition hover:text-white"
                      aria-label={`Sort by ${c.label}, ${sortKey === c.sort ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'not sorted'}`}
                    >
                      {c.label}
                      {sortKey === c.sort &&
                        (sortDir === 'asc' ? (
                          <ArrowUp className="size-3.5" aria-hidden />
                        ) : (
                          <ArrowDown className="size-3.5" aria-hidden />
                        ))}
                    </button>
                  ) : (
                    c.label
                  )}
                </th>
              ))}
              <th scope="col" className="px-3 py-3 font-medium text-fg-dim">
                Signals
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredContacts.map((c) => (
              <ContactRow
                key={c.id}
                contact={c}
                detailOpen={c.id === selectedId}
                assistantChecked={assistantTargetIds.includes(c.id)}
                onOpenDetail={() => setSelectedId(c.id)}
                onToggleAssistant={() => toggleAssistantTarget(c.id)}
                onToggleStar={(e) => {
                  e.stopPropagation()
                  updateContact(c.id, { starred: !c.starred })
                }}
              />
            ))}
          </tbody>
        </table>
      </div>
      {filteredContacts.length === 0 && (
        <p className="px-6 py-16 text-center text-sm text-fg-muted">
          No rows match your filters. Try clearing search or showing blank rows.
        </p>
      )}
    </div>
  )
}

function ContactRow({
  contact: c,
  detailOpen,
  assistantChecked,
  onOpenDetail,
  onToggleAssistant,
  onToggleStar,
}: {
  contact: Contact
  detailOpen: boolean
  assistantChecked: boolean
  onOpenDetail: () => void
  onToggleAssistant: () => void
  onToggleStar: (e: React.MouseEvent) => void
}) {
  const level = contactPriority(c)
  const signals = noteSignals(c.notes)

  return (
    <tr
      tabIndex={0}
      aria-selected={detailOpen}
      onClick={onOpenDetail}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onOpenDetail()
        }
      }}
      className={cn(
        'cursor-pointer border-b border-white/[0.06] transition focus-visible:bg-white/[0.06] focus-visible:outline-none',
        detailOpen && 'bg-[#c9a227]/12',
        !detailOpen && 'hover:bg-white/[0.04]',
        assistantChecked && 'border-l-2 border-l-sky-400/55',
      )}
    >
      <td className="px-2 py-3" onClick={(e) => e.stopPropagation()}>
        <input
          type="checkbox"
          checked={assistantChecked}
          onChange={() => onToggleAssistant()}
          className="size-3.5 rounded border-white/30 accent-[#c9a227]"
          aria-label={`Include ${c.name || 'this row'} for assistant`}
        />
      </td>
      <td className="px-2 py-3">
        <button
          type="button"
          onClick={onToggleStar}
          className={cn(
            'rounded-lg p-1.5 transition',
            c.starred ? 'text-[#c9a227]' : 'text-fg-subtle hover:text-fg-dim',
          )}
          aria-label={c.starred ? 'Unstar' : 'Star'}
        >
          <Star
            className={cn('size-4', c.starred && 'fill-current')}
            strokeWidth={1.75}
            aria-hidden
          />
        </button>
      </td>
      <td className="max-w-[200px] px-3 py-3">
        <div className="flex items-center gap-2">
          <span className="truncate font-medium text-white">{c.name || '—'}</span>
          <PriorityPill level={level} />
        </div>
        {c.spouseChild.trim() && (
          <p className="mt-0.5 truncate text-xs text-fg-subtle">{c.spouseChild}</p>
        )}
      </td>
      <td className="whitespace-nowrap px-3 py-3 text-white/70">{c.phone || '—'}</td>
      <td className="max-w-[160px] truncate px-3 py-3 text-fg-muted" title={c.outreachBy}>
        {c.outreachBy || '—'}
      </td>
      <td className="max-w-[200px] px-3 py-3 text-xs text-[#b8c9be]" title={c.nextCallVisit}>
        {c.nextCallVisit || '—'}
      </td>
      <td className="whitespace-nowrap px-3 py-3 text-xs text-fg-dim">
        {c.lastUpdateEntered || '—'}
      </td>
      <td className="px-3 py-3">
        <div className="flex flex-wrap gap-1">
          {signals.slice(0, 3).map((s) => (
            <span
              key={s}
              className="rounded-md bg-white/8 px-1.5 py-0.5 text-[10px] capitalize text-white/60"
            >
              {s}
            </span>
          ))}
          {signals.length === 0 && <span className="text-fg-subtle">—</span>}
        </div>
      </td>
    </tr>
  )
}
