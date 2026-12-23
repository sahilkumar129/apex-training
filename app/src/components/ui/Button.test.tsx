import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { Button } from './Button'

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

function render(node: React.ReactNode): HTMLButtonElement {
  host = document.body.appendChild(document.createElement('div'))
  root = createRoot(host)
  act(() => root!.render(node))
  return host.querySelector('button')!
}

describe('Button', () => {
  it('never fades: no opacity class, a flat disabled state instead', () => {
    const b = render(<Button disabled>Save</Button>)
    expect(b.disabled).toBe(true)
    expect(b.className).not.toMatch(/opacity/)
    expect(b.className).toContain('disabled:text-text-disabled')
    expect(b.className).toContain('disabled:bg-surface-2')
  })

  it('loading disables the button and marks it busy', () => {
    const b = render(<Button loading>Saving</Button>)
    expect(b.disabled).toBe(true)
    expect(b.getAttribute('aria-busy')).toBe('true')
  })

  it('danger uses the danger token, not the pain-light red', () => {
    const b = render(<Button variant="danger">Delete</Button>)
    expect(b.className).toContain('text-danger')
    expect(b.className).not.toContain('pain-red')
  })

  it('is a 52 px comfort target by default and 44 px at size min', () => {
    expect(render(<Button>Go</Button>).className).toContain('min-h-hit-comfort')
    act(() => root?.unmount())
    host?.remove()
    expect(render(<Button size="min">Go</Button>).className).toContain('min-h-hit-min')
  })
})
