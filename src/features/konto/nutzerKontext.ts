import { createContext, useContext } from 'react'
import type { Nutzer } from '@/services/auth'

export interface NutzerStand {
  nutzer: Nutzer | null
  laedt: boolean
}

export const NutzerKontext = createContext<NutzerStand>({ nutzer: null, laedt: false })
export const useNutzer = () => useContext(NutzerKontext)
