import { FileSpreadsheet, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { useContacts } from '../context/ContactsContext'
import { useEscapeToClose } from '../hooks/useEscapeToClose'
import { useFocusOnOpen } from '../hooks/useFocusOnOpen'

export function ImportModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { importFromText, loadSampleCsv, importError, setImportError } = useContacts()
  const [mode, setMode] = useState<'merge' | 'replace'>('replace')
  const inputRef = useRef<HTMLInputElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  useEscapeToClose(open, onClose)
  useFocusOnOpen(open, panelRef)

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setImportError(null)
    const text = await file.text()
    const ok = importFromText(text, mode)
    e.target.value = ''
    if (ok) onClose()
  }

  if (!open) return null

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-title"
        aria-describedby={
          importError ? 'import-desc import-error-desc' : 'import-desc'
        }
        className="glass-strong m-auto max-w-lg w-full rounded-2xl p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#c9a227]/20 p-3 text-[#c9a227]">
              <FileSpreadsheet className="size-6" strokeWidth={1.75} aria-hidden />
            </div>
            <div>
              <h2 id="import-title" className="font-display text-xl font-semibold text-white">
                Import spreadsheet
              </h2>
              <p id="import-desc" className="mt-1 text-sm text-fg-muted">
                Matches your “Outreach” CSV columns. UTF-8 and Excel exports are fine.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-fg-dim transition hover:bg-white/10 hover:text-white"
            aria-label="Close import dialog"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>

        <div className="mt-6 space-y-4">
          <fieldset className="space-y-3 border-0 p-0">
            <legend className="text-sm font-medium text-white/80">Import mode</legend>
            <div className="flex gap-3">
              <label className="flex flex-1 cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-black/30 px-4 py-3 text-sm has-[:checked]:border-[#c9a227]/50 has-[:checked]:bg-[#c9a227]/10">
                <input
                  id="import-mode-replace"
                  type="radio"
                  name="import-mode"
                  checked={mode === 'replace'}
                  onChange={() => setMode('replace')}
                  className="accent-[#c9a227]"
                />
                <span className="text-white">Replace all data</span>
              </label>
              <label className="flex flex-1 cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-black/30 px-4 py-3 text-sm has-[:checked]:border-[#c9a227]/50 has-[:checked]:bg-[#c9a227]/10">
                <input
                  id="import-mode-merge"
                  type="radio"
                  name="import-mode"
                  checked={mode === 'merge'}
                  onChange={() => setMode('merge')}
                  className="accent-[#c9a227]"
                />
                <span className="text-white">Merge on top</span>
              </label>
            </div>
          </fieldset>

          <input
            ref={inputRef}
            id="import-csv-file"
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={onFile}
            aria-label="CSV file to import"
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="w-full rounded-xl border border-dashed border-white/20 bg-white/5 py-10 text-sm font-medium text-white/80 transition hover:border-[#c9a227]/40 hover:bg-white/[0.07]"
          >
            Choose a .csv file to import
          </button>

          <button
            type="button"
            onClick={async () => {
              const ok = await loadSampleCsv()
              if (ok) onClose()
            }}
            className="w-full rounded-xl bg-white/10 py-3 text-sm font-medium text-white transition hover:bg-white/15"
          >
            Load bundled sample list
          </button>

          {importError && (
            <p
              id="import-error-desc"
              role="alert"
              className="rounded-lg bg-red-500/15 px-3 py-2 text-sm text-red-200"
            >
              {importError}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
