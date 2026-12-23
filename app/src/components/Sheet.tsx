import type { ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'
import { nextFocusIndex } from '../lib/focusTrap'
import { usePresence } from '../lib/usePresence'

interface SheetProps {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function Sheet({ open, title, onClose, children }: SheetProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const dragStart = useRef<number | null>(null)
  const [dragY, setDragY] = useState(0)
  const [dragging, setDragging] = useState(false)
  const { mounted, closing } = usePresence(open, '--dur-base')

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
        return
      }
      if (e.key !== 'Tab' || !dialogRef.current) return
      const items = [...dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)]
      if (items.length === 0) {
        e.preventDefault()
        dialogRef.current.focus()
        return
      }
      const current = items.indexOf(document.activeElement as HTMLElement)
      const next = nextFocusIndex(items.length, current, e.shiftKey)
      // Only intercept at the edges; native order handles the rest.
      if (current === -1 || (e.shiftKey && current === 0) || (!e.shiftKey && current === items.length - 1)) {
        e.preventDefault()
        items[next]?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  // Move focus in, make the rest of the screen inert, restore focus on close.
  useEffect(() => {
    if (!open) return
    const previouslyFocused = document.activeElement as HTMLElement | null
    dialogRef.current?.focus()
    const root = rootRef.current
    const inerted: HTMLElement[] = []
    if (root?.parentElement) {
      for (const sibling of Array.from(root.parentElement.children)) {
        if (sibling !== root && sibling instanceof HTMLElement && !sibling.hasAttribute('inert')) {
          sibling.setAttribute('inert', '')
          inerted.push(sibling)
        }
      }
    }
    return () => {
      for (const el of inerted) el.removeAttribute('inert')
      previouslyFocused?.focus?.()
    }
  }, [open])

  if (!mounted) return null

  return (
    <div
      ref={rootRef}
      className={['absolute inset-0 z-40 flex flex-col justify-end', closing ? 'pointer-events-none' : ''].join(' ')}
      inert={closing || undefined}
    >
      <button
        type="button"
        aria-label="Dismiss"
        tabIndex={-1}
        className={['absolute inset-0 bg-scrim', closing ? 'scrim-out' : 'scrim-in'].join(' ')}
        onClick={onClose}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={[closing ? 'sheet-out' : 'sheet-in', 'relative z-10 max-h-[85%] overflow-auto rounded-t-sheet border border-hairline bg-surface px-4 pb-6 pt-2 outline-none'].join(' ')}
        style={{
          paddingBottom: 'calc(1.5rem + var(--safe-bottom))',
          transform: dragY > 0 ? `translateY(${dragY}px)` : undefined,
          transition: dragging ? 'none' : 'transform var(--dur-base) var(--ease-standard)',
        }}
      >
        <div
          className="mx-auto mb-2 flex h-6 w-16 cursor-grab touch-none items-center justify-center"
          aria-hidden="true"
          onPointerDown={(e) => {
            dragStart.current = e.clientY
            setDragging(true)
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerMove={(e) => {
            if (dragStart.current == null) return
            setDragY(Math.max(0, e.clientY - dragStart.current))
          }}
          onPointerUp={() => {
            const dismiss = dragY > 90
            dragStart.current = null
            setDragging(false)
            setDragY(0)
            if (dismiss) onClose()
          }}
          onPointerCancel={() => {
            dragStart.current = null
            setDragging(false)
            setDragY(0)
          }}
        >
          <span className="h-1 w-10 rounded-full bg-hairline" />
        </div>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-title-2 tracking-title font-semibold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 min-w-11 text-callout text-text-3"
          >
            Close
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
