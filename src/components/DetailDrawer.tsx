import {
  Calendar,
  ClipboardCopy,
  Heart,
  MapPin,
  StickyNote,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useContacts } from '../context/ContactsContext'
import { noteSignals } from '../lib/insights'
import { cn } from '../lib/utils'

const fields: { key: keyof import('../types/contact').Contact; label: string; rows?: number }[] =
  [
    { key: 'name', label: 'Name' },
    { key: 'spouseChild', label: 'Spouse / child' },
    { key: 'phone', label: 'Phone' },
    { key: 'address', label: 'Address' },
    { key: 'lastContact', label: 'Last contact' },
    { key: 'outreachBy', label: 'Outreach by' },
    { key: 'birthdate', label: 'Birthdate' },
    { key: 'lastUpdateEntered', label: 'Last update entered' },
    { key: 'nextCallVisit', label: 'Next call / visit' },
    { key: 'notes', label: 'Notes', rows: 8 },
  ]

export function DetailDrawer() {
  const {
    contacts,
    selectedId,
    setSelectedId,
    updateContact,
    deleteContact,
  } = useContacts()

  const contact = useMemo(
    () => contacts.find((c) => c.id === selectedId) ?? null,
    [contacts, selectedId],
  )

  if (!contact) return null

  const c = contact
  const signals = noteSignals(c.notes)

  function patch(key: (typeof fields)[number]['key'], value: string) {
    updateContact(c.id, { [key]: value })
  }

  return (
    <>
      <button
        type="button"
        aria-label="Close panel"
        className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] lg:bg-black/40"
        onClick={() => setSelectedId(null)}
      />
      <aside
        className={cn(
          'fixed right-0 top-0 z-50 flex h-full w-full max-w-lg flex-col border-l border-white/10',
          'glass-strong shadow-2xl',
        )}
      >
        <header className="flex items-start justify-between gap-3 border-b border-white/10 p-5">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wider text-[#c9a227]/90">
              Pastoral record
            </p>
            <h2 className="font-display mt-1 truncate text-2xl font-semibold text-white">
              {c.name || 'Unnamed'}
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => updateContact(c.id, { starred: !c.starred })}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 transition',
                  c.starred
                    ? 'bg-[#c9a227]/20 text-[#f5e6a8] ring-[#c9a227]/40'
                    : 'bg-white/5 text-white/50 ring-white/15 hover:text-white/80',
                )}
              >
                <Heart className={cn('size-3.5', c.starred && 'fill-current')} />
                {c.starred ? 'Starred' : 'Star'}
              </button>
              {c.phone.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(c.phone)
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/8 px-3 py-1 text-xs font-medium text-white/75 ring-1 ring-white/15 transition hover:bg-white/12"
                >
                  <ClipboardCopy className="size-3.5" />
                  Copy phone
                </button>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSelectedId(null)}
            className="rounded-lg p-2 text-white/45 transition hover:bg-white/10 hover:text-white"
            aria-label="Close"
          >
            <X className="size-5" />
          </button>
        </header>

        <div className="scroll-thin flex-1 overflow-y-auto p-5">
          {signals.length > 0 && (
            <section className="mb-6 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-200/80">
                Auto-detected from notes
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {signals.map((s) => (
                  <span
                    key={s}
                    className="rounded-md bg-black/30 px-2 py-0.5 text-xs capitalize text-amber-100/90"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </section>
          )}

          <section className="space-y-4">
            {fields.map(({ key, label, rows }) => (
              <label key={key} className="block">
                <span className="mb-1.5 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-white/40">
                  {iconFor(key)}
                  {label}
                </span>
                {rows ? (
                  <textarea
                    value={String(c[key] ?? '')}
                    onChange={(e) => patch(key, e.target.value)}
                    rows={rows}
                    className={cn(
                      'w-full resize-y rounded-xl border border-white/12 bg-black/35 px-3 py-2.5',
                      'text-sm text-white placeholder:text-white/25',
                      'outline-none focus:border-[#c9a227]/45 focus:ring-2 focus:ring-[#c9a227]/25',
                    )}
                  />
                ) : (
                  <input
                    type="text"
                    value={String(c[key] ?? '')}
                    onChange={(e) => patch(key, e.target.value)}
                    className={cn(
                      'w-full rounded-xl border border-white/12 bg-black/35 px-3 py-2.5',
                      'text-sm text-white',
                      'outline-none focus:border-[#c9a227]/45 focus:ring-2 focus:ring-[#c9a227]/25',
                    )}
                  />
                )}
              </label>
            ))}
          </section>

          <TagsEditor
            key={c.id}
            initialTags={c.tags}
            onCommit={(tags) => updateContact(c.id, { tags })}
          />

          <p className="mt-6 text-[11px] text-white/30">
            Changes save automatically to this browser. Export CSV for backups or Excel.
          </p>
        </div>

        <footer className="border-t border-white/10 p-4">
          <button
            type="button"
            onClick={() => {
              if (
                confirm(
                  'Remove this person from the list? You can re-import from CSV if needed.',
                )
              ) {
                deleteContact(c.id)
              }
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 py-3 text-sm font-medium text-red-200 transition hover:bg-red-500/20"
          >
            <Trash2 className="size-4" />
            Delete record
          </button>
        </footer>
      </aside>
    </>
  )
}

function TagsEditor({
  initialTags,
  onCommit,
}: {
  initialTags: string[]
  onCommit: (tags: string[]) => void
}) {
  const [draft, setDraft] = useState(() => initialTags.join(', '))
  return (
    <section className="mt-6">
      <label className="block">
        <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-white/40">
          Tags (comma-separated)
        </span>
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => {
            const tags = draft
              .split(/[,;]/)
              .map((s) => s.trim())
              .filter(Boolean)
            onCommit(tags)
          }}
          placeholder="e.g. widowed, senior chapel, follow-up"
          className={cn(
            'w-full rounded-xl border border-white/12 bg-black/35 px-3 py-2.5',
            'text-sm text-white placeholder:text-white/25',
            'outline-none focus:border-[#c9a227]/45 focus:ring-2 focus:ring-[#c9a227]/25',
          )}
        />
      </label>
    </section>
  )
}

function iconFor(key: string) {
  const cls = 'size-3.5 text-[#c9a227]/70'
  switch (key) {
    case 'name':
      return <User className={cls} />
    case 'spouseChild':
      return <Users className={cls} />
    case 'address':
      return <MapPin className={cls} />
    case 'nextCallVisit':
    case 'lastContact':
    case 'lastUpdateEntered':
      return <Calendar className={cls} />
    case 'notes':
      return <StickyNote className={cls} />
    default:
      return null
  }
}
