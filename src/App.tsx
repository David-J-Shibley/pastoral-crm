import { useState } from 'react'
import { Church } from 'lucide-react'
import { ContactsProvider, useContacts } from './context/ContactsContext'
import { StatsRow } from './components/StatsRow'
import { Toolbar } from './components/Toolbar'
import { ImportModal } from './components/ImportModal'
import { ContactTable } from './components/ContactTable'
import { ContactGrid } from './components/ContactGrid'
import { DetailDrawer } from './components/DetailDrawer'
import { AssistantDock } from './components/AssistantDock'

function MainView() {
  const { viewMode } = useContacts()
  return viewMode === 'table' ? <ContactTable /> : <ContactGrid />
}

function Shell() {
  const [importOpen, setImportOpen] = useState(false)

  return (
    <div className="mesh-bg min-h-screen">
      <div className="mx-auto max-w-[1600px] px-4 pb-16 pt-8 sm:px-6 lg:px-10">
        <header className="mb-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/5 px-3 py-1 text-xs font-medium text-[#c9a227] ring-1 ring-[#c9a227]/25">
              <Church className="size-3.5" strokeWidth={2} />
              Local-first · Private to this device
            </div>
            <h1 className="font-display mt-4 text-4xl font-semibold tracking-tight text-white sm:text-5xl">
              Shepherd’s Ledger
            </h1>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-white/55">
              A calm workspace for outreach lists: search, star, tag, and track next steps—then round-trip
              with CSV whenever you need Excel or a church database export.
            </p>
          </div>
        </header>

        <StatsRow />

        <div className="mt-8 space-y-6">
          <Toolbar onOpenImport={() => setImportOpen(true)} />
          <MainView />
        </div>
      </div>

      <ImportModal open={importOpen} onClose={() => setImportOpen(false)} />
      <DetailDrawer />
      <AssistantDock />
    </div>
  )
}

export default function App() {
  return (
    <ContactsProvider>
      <Shell />
    </ContactsProvider>
  )
}
