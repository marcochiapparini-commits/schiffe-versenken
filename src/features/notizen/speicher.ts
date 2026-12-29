import { backend } from '@/services/supabase'

export const MAX_TITEL = 120
export const MAX_TEXT = 4000

export interface Notiz {
  id: string
  titel: string
  text: string
}

/** Die Oberfläche kennt nur diese Schnittstelle, nicht den Anbieter dahinter. */
export interface NotizSpeicher {
  liste(): Promise<Notiz[]>
  neu(notiz: Omit<Notiz, 'id'>): Promise<Notiz>
  loesche(id: string): Promise<void>
}

const SCHLUESSEL = 'notizen'

export const lokalerSpeicher: NotizSpeicher = {
  async liste() {
    return JSON.parse(localStorage.getItem(SCHLUESSEL) ?? '[]') as Notiz[]
  },
  async neu(notiz) {
    const gespeichert = { ...notiz, id: crypto.randomUUID() }
    localStorage.setItem(SCHLUESSEL, JSON.stringify([gespeichert, ...(await this.liste())]))
    return gespeichert
  },
  async loesche(id) {
    const rest = (await this.liste()).filter((n) => n.id !== id)
    localStorage.setItem(SCHLUESSEL, JSON.stringify(rest))
  },
}

// Kein Filter auf die Nutzer-ID nötig: Row Level Security liefert nur eigene Zeilen.
export const supabaseSpeicher: NotizSpeicher = {
  async liste() {
    const { data, error } = await backend()
      .from('notizen')
      .select('id, titel, text')
      .order('erstellt_am', { ascending: false })
      .limit(100)
    if (error) throw error
    return data
  },
  async neu(notiz) {
    const { data, error } = await backend()
      .from('notizen')
      .insert(notiz)
      .select('id, titel, text')
      .single()
    if (error) throw error
    return data
  },
  async loesche(id) {
    const { error } = await backend().from('notizen').delete().eq('id', id)
    if (error) throw error
  },
}
