import type { ReactNode } from 'react'

export function PhoneFrame({ children }: { children: ReactNode }) {
  return (
    <div data-chrome className="flex min-h-full items-center justify-center p-4 max-md:p-0">
      <div
        className="relative flex h-[100dvh] w-full max-w-[390px] flex-col overflow-hidden bg-bg shadow-2xl max-md:max-w-none max-md:shadow-none md:h-[844px] md:max-h-[90dvh] md:rounded-[36px] md:border md:border-hairline"
      >
        <div className="pointer-events-none absolute left-1/2 top-2 z-50 hidden h-6 w-28 -translate-x-1/2 rounded-full bg-black/80 md:block" />
        {children}
      </div>
    </div>
  )
}
