import { Heart, Sparkles, Users, CalendarClock } from 'lucide-react'
import { useMemo } from 'react'
import { useContacts } from '../context/ContactsContext'
import { contactPriority } from '../lib/insights'
import { cn } from '../lib/utils'

export function StatsRow() {
  const { contacts } = useContacts()

  const stats = useMemo(() => {
    const visible = contacts.filter(
      (c) =>
        c.name.trim() || c.phone.trim() || c.notes.trim() || c.outreachBy.trim(),
    )
    const high = visible.filter((c) => contactPriority(c) === 'high').length
    const withNext = visible.filter((c) => c.nextCallVisit.trim()).length
    const starred = visible.filter((c) => c.starred).length
    return {
      total: visible.length,
      high,
      withNext,
      starred,
    }
  }, [contacts])

  const items = [
    {
      label: 'Active records',
      value: stats.total,
      icon: Users,
      tint: 'from-emerald-500/20 to-teal-600/10',
    },
    {
      label: 'Flagged priority',
      value: stats.high,
      icon: Sparkles,
      tint: 'from-amber-500/25 to-orange-600/10',
    },
    {
      label: 'Has next step',
      value: stats.withNext,
      icon: CalendarClock,
      tint: 'from-sky-500/20 to-blue-600/10',
    },
    {
      label: 'Starred',
      value: stats.starred,
      icon: Heart,
      tint: 'from-rose-500/20 to-pink-600/10',
    },
  ]

  return (
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Outreach summary statistics">
      {items.map(({ label, value, icon: Icon, tint }) => (
        <div
          key={label}
          className={cn(
            'glass relative overflow-hidden rounded-2xl px-5 py-4',
            'bg-linear-to-br',
            tint,
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-fg-dim">
                {label}
              </p>
              <p className="font-display mt-1 text-3xl font-semibold tabular-nums text-white">
                {value}
              </p>
            </div>
            <div className="rounded-xl bg-white/10 p-2.5 text-[#c9a227]" aria-hidden>
              <Icon className="size-5" strokeWidth={1.75} />
            </div>
          </div>
        </div>
      ))}
    </section>
  )
}
