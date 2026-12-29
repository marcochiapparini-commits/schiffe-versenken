import { useEffect, useState, type ReactNode } from 'react'
import { hatBackend } from '@/config/env'
import { beobachteNutzer } from '@/services/auth'
import { NutzerKontext, type NutzerStand } from './nutzerKontext'

export function NutzerProvider({ children }: { children: ReactNode }) {
  const [stand, setStand] = useState<NutzerStand>({ nutzer: null, laedt: hatBackend })
  useEffect(() => beobachteNutzer((nutzer) => setStand({ nutzer, laedt: false })), [])
  return <NutzerKontext value={stand}>{children}</NutzerKontext>
}
