import type { ReactNode } from 'react'

export function Karte({ children }: { children: ReactNode }) {
  return <div className="rounded-karte border border-rand bg-flaeche p-4">{children}</div>
}
