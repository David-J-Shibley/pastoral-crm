import { useEffect, type RefObject } from 'react'

/** Moves focus to `ref` when `active` becomes true (e.g. dialog open). */
export function useFocusOnOpen(active: boolean, ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!active) return
    const id = requestAnimationFrame(() => {
      ref.current?.focus()
    })
    return () => cancelAnimationFrame(id)
  }, [active, ref])
}
