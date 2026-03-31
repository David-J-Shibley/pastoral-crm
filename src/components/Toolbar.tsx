import {
  Download,
  Grid3x3,
  Plus,
  Search,
  Sparkles,
  Table2,
  Upload,
} from 'lucide-react'
import { useContacts } from '../context/ContactsContext'
import { cn } from '../lib/utils'

export function Toolbar({ onOpenImport }: { onOpenImport: () => void }) {
  const {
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
    exportCsv,
    addContact,
    outreachOptions,
    assistantTargetIds,
    selectAllAssistantTargetsVisible,
    clearAssistantTargets,
    filteredContacts,
  } = useContacts()

  return (
    <div className="glass-strong flex flex-col gap-4 rounded-2xl p-4 sm:p-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative min-w-0 flex-1">
          <label htmlFor="crm-search" className="sr-only">
            Search contacts
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-fg-subtle"
            strokeWidth={2}
            aria-hidden
          />
          <input
            id="crm-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search names, phones, notes, addresses…"
            className={cn(
              'w-full rounded-xl border border-white/10 bg-black/30 py-2.5 pl-10 pr-4',
              'text-sm text-white placeholder:text-fg-subtle',
              'outline-none ring-[#c9a227]/40 focus:border-[#c9a227]/50 focus:ring-2',
            )}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenImport}
            className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white/15"
          >
            <Upload className="size-4" aria-hidden />
            Import CSV
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-[#2d5a4a] to-[#1a3d32] px-4 py-2.5 text-sm font-medium text-white shadow-lg shadow-black/30 transition hover:brightness-110"
          >
            <Download className="size-4" aria-hidden />
            Export CSV
          </button>
          <button
            type="button"
            onClick={addContact}
            className="inline-flex items-center gap-2 rounded-xl bg-[#c9a227] px-4 py-2.5 text-sm font-semibold text-[#0f1419] shadow-lg shadow-amber-900/30 transition hover:brightness-105"
          >
            <Plus className="size-4" aria-hidden />
            New person
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-2 border-t border-white/10 pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3">
        <div className="flex flex-wrap items-center gap-2 text-sm text-white/60">
          <Sparkles className="size-4 shrink-0 text-[#c9a227]" strokeWidth={2} aria-hidden />
          <span>
            <strong className="font-medium text-white/85">{assistantTargetIds.length}</strong> checked
            for assistant
            {filteredContacts.length > 0 && (
              <span className="text-fg-subtle"> · {filteredContacts.length} visible</span>
            )}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={selectAllAssistantTargetsVisible}
            disabled={filteredContacts.length === 0}
            className="rounded-lg border border-white/15 bg-white/8 px-3 py-1.5 text-xs font-medium text-white/90 transition hover:bg-white/12 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Select all visible
          </button>
          <button
            type="button"
            onClick={clearAssistantTargets}
            disabled={assistantTargetIds.length === 0}
            className="rounded-lg border border-white/15 bg-transparent px-3 py-1.5 text-xs font-medium text-white/70 transition hover:bg-white/8 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Clear assistant selection
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-white/10 pt-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <select
            id="crm-filter-outreach"
            value={outreachFilter}
            onChange={(e) => setOutreachFilter(e.target.value)}
            aria-label="Filter by outreach assignee"
            className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-[#c9a227]/40"
          >
            <option value="">All outreach assignees</option>
            {outreachOptions.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
          <select
            id="crm-filter-priority"
            value={priorityFilter}
            onChange={(e) =>
              setPriorityFilter(e.target.value as 'all' | 'high' | 'medium' | 'low')
            }
            aria-label="Filter by inferred priority"
            className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-[#c9a227]/40"
          >
            <option value="all">All priority levels</option>
            <option value="high">High priority</option>
            <option value="medium">Medium</option>
            <option value="low">Low / sparse</option>
          </select>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-sm text-white/80">
            <input
              type="checkbox"
              checked={showEmpty}
              onChange={(e) => setShowEmpty(e.target.checked)}
              className="size-3.5 rounded border-white/30 accent-[#c9a227]"
            />
            Show blank rows
          </label>
        </div>
        <div
          className="flex items-center gap-1 rounded-xl border border-white/10 bg-black/25 p-1"
          role="group"
          aria-label="View layout"
        >
          <button
            type="button"
            onClick={() => setViewMode('table')}
            aria-pressed={viewMode === 'table'}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition',
              viewMode === 'table'
                ? 'bg-white/15 text-white'
                : 'text-fg-dim hover:text-white/80',
            )}
          >
            <Table2 className="size-4" aria-hidden />
            Table
          </button>
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            aria-pressed={viewMode === 'grid'}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition',
              viewMode === 'grid'
                ? 'bg-white/15 text-white'
                : 'text-fg-dim hover:text-white/80',
            )}
          >
            <Grid3x3 className="size-4" aria-hidden />
            Cards
          </button>
        </div>
      </div>
    </div>
  )
}
