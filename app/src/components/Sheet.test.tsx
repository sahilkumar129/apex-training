import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { Sheet } from './Sheet'

beforeAll(() => {
  ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
})

let root: Root | undefined
let host: HTMLElement | undefined

afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
  root = undefined
  host = undefined
})

function mount(open: boolean) {
  host ??= document.body.appendChild(document.createElement('div'))
  root ??= createRoot(host)
  act(() => {
    root!.render(
      <div id="stage">
        <main id="page">
          <button id="opener">open</button>
        </main>
        <Sheet open={open} title="Test" onClose={() => undefined}>
          <button id="inside">inside</button>
        </Sheet>
      </div>,
    )
  })
}

describe('Sheet accessibility', () => {
  it('moves focus into the dialog, makes the page inert, and restores focus on close', () => {
    mount(false)
    const opener = document.getElementById('opener')!
    opener.focus()
    expect(document.activeElement).toBe(opener)

    mount(true)
    const dialog = document.querySelector('[role="dialog"]') as HTMLElement
    expect(dialog).not.toBeNull()
    expect(document.activeElement).toBe(dialog)
    expect(document.getElementById('page')!.hasAttribute('inert')).toBe(true)

    mount(false)
    expect(document.getElementById('page')!.hasAttribute('inert')).toBe(false)
    expect(document.activeElement).toBe(opener)
  })

  it('leaves the DOM after closing, once the exit animation time has passed', () => {
    vi.useFakeTimers()
    document.documentElement.style.setProperty('--dur-base', '200ms')
    try {
      mount(true)
      expect(document.querySelector('[role="dialog"]')).not.toBeNull()

      mount(false)
      // Still mounted and inert while it animates out.
      const dialog = document.querySelector('[role="dialog"]') as HTMLElement
      expect(dialog).not.toBeNull()
      expect(dialog.className).toContain('sheet-out')
      expect(dialog.closest('[inert]')).not.toBeNull()

      act(() => {
        vi.advanceTimersByTime(300)
      })
      expect(document.querySelector('[role="dialog"]')).toBeNull()
    } finally {
      document.documentElement.style.removeProperty('--dur-base')
      vi.useRealTimers()
    }
  })

  it('unmounts at once when motion is off (duration token is 0)', () => {
    document.documentElement.style.setProperty('--dur-base', '0ms')
    try {
      mount(true)
      mount(false)
      expect(document.querySelector('[role="dialog"]')).toBeNull()
    } finally {
      document.documentElement.style.removeProperty('--dur-base')
    }
  })
})
