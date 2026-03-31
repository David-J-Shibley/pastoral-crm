import { MapPin, Phone, Star } from 'lucide-react'
import { useContacts } from '../context/ContactsContext'
import { contactPriority, noteSignals } from '../lib/insights'
import { cn } from '../lib/utils'

export function ContactGrid() {
  const {
    contacts,
    filteredContacts,
    selectedId,
    setSelectedId,
    assistantTargetIds,
    toggleAssistantTarget,
    updateContact,
  } = useContacts()

  if (contacts.length === 0) {
    return (
      <div className="glass-strong rounded-2xl px-6 py-20 text-center">
        <p className="font-display text-lg text-white">No outreach list yet</p>
        <p className="mx-auto mt-2 max-w-md text-sm text-fg-muted">
          Import a CSV or load the sample from the toolbar to see cards here.
        </p>
      </div>
    )
  }

  if (filteredContacts.length === 0) {
    return (
      <p className="rounded-2xl border border-white/10 bg-black/20 py-16 text-center text-sm text-fg-muted">
        No rows match your filters.
      </p>
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {filteredContacts.map((c) => {
        const forAssistant = assistantTargetIds.includes(c.id)
        const detailOpen = selectedId === c.id
        return (
          <article
            key={c.id}
            tabIndex={0}
            aria-label={[
              c.name || 'Contact',
              detailOpen ? 'details open' : 'press Enter or Space to open details',
              forAssistant ? 'checked for assistant' : '',
            ]
              .filter(Boolean)
              .join(', ')}
            onClick={() => setSelectedId(c.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                setSelectedId(c.id)
              }
            }}
            className={cn(
              'glass cursor-pointer rounded-2xl p-5 transition',
              'hover:border-[#c9a227]/25 hover:bg-white/[0.06]',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c9a227]/50',
              detailOpen && 'border-[#c9a227]/40 bg-[#c9a227]/10 ring-1 ring-[#c9a227]/30',
              forAssistant && 'ring-1 ring-sky-500/35',
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <label
                className="flex cursor-pointer items-start gap-2"
                onClick={(e) => e.stopPropagation()}
              >
                <input
                  type="checkbox"
                  checked={forAssistant}
                  onChange={() => toggleAssistantTarget(c.id)}
                  className="mt-1 size-3.5 shrink-0 rounded border-white/30 accent-[#c9a227]"
                  aria-label={`Include ${c.name || 'this person'} for assistant`}
                />
                <div className="min-w-0">
                  <h3 className="font-display truncate text-lg font-semibold text-white">
                    {c.name || 'Unnamed'}
                  </h3>
                  {c.spouseChild.trim() && (
                    <p className="mt-0.5 truncate text-sm text-fg-muted">{c.spouseChild}</p>
                  )}
                </div>
              </label>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  updateContact(c.id, { starred: !c.starred })
                }}
                className={cn(
                  'shrink-0 rounded-lg p-2 transition',
                  c.starred ? 'text-[#c9a227]' : 'text-fg-subtle hover:text-fg-dim',
                )}
                aria-label="Star"
              >
                <Star
                className={cn('size-5', c.starred && 'fill-current')}
                strokeWidth={1.75}
                aria-hidden
              />
              </button>
            </div>
            <PriorityBadge level={contactPriority(c)} />
            <div className="mt-4 space-y-2 text-sm text-white/60">
              {c.phone.trim() && (
                <p className="flex items-center gap-2">
                  <Phone className="size-3.5 shrink-0 text-[#c9a227]/80" aria-hidden />
                  <span className="truncate">{c.phone}</span>
                </p>
              )}
              {c.address.trim() && (
                <p className="flex items-start gap-2">
                  <MapPin className="mt-0.5 size-3.5 shrink-0 text-[#c9a227]/80" aria-hidden />
                  <span className="line-clamp-2">{c.address}</span>
                </p>
              )}
              {c.outreachBy.trim() && (
                <p>
                  <span className="text-fg-subtle">Outreach:</span>{' '}
                  <span className="text-white/75">{c.outreachBy}</span>
                </p>
              )}
              {c.nextCallVisit.trim() && (
                <p className="rounded-lg bg-black/30 px-2 py-1.5 text-xs text-[#c4d4c9]">
                  <span className="text-fg-subtle">Next:</span> {c.nextCallVisit}
                </p>
              )}
            </div>
            <SignalChips notes={c.notes} tags={c.tags} />
          </article>
        )
      })}
    </div>
  )
}

function PriorityBadge({ level }: { level: 'high' | 'medium' | 'low' }) {
  const map = {
    high: 'text-amber-200 ring-amber-400/35 bg-amber-500/15',
    medium: 'text-white/80 ring-white/15 bg-white/8',
    low: 'text-fg-subtle ring-white/10 bg-white/5',
  }
  return (
    <span
      className={cn(
        'mt-2 inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ring-1',
        map[level],
      )}
    >
      {level} priority
    </span>
  )
}

function SignalChips({ notes, tags }: { notes: string; tags: string[] }) {
  const auto = noteSignals(notes)
  const merged = [...new Set([...tags, ...auto])].slice(0, 5)
  if (merged.length === 0) return null
  return (
    <div className="mt-4 flex flex-wrap gap-1.5 border-t border-white/10 pt-3">
      {merged.map((t) => (
        <span
          key={t}
          className="rounded-md bg-black/35 px-2 py-0.5 text-[11px] capitalize text-fg-dim"
        >
          {t}
        </span>
      ))}
    </div>
  )
}
