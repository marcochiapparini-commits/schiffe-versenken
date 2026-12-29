export interface Fall {
  name: string
  eingabe: { text: string; sprache: 'de' | 'en' }
  erwartet: 'ok' | 'abgelehnt'
  /** Regulärer Ausdruck ohne Beachtung der Grossschreibung. */
  enthaelt?: string
}

export interface Ausgang {
  status: number
  titel?: string
}

/** Liefert den Grund, warum ein Fall nicht bestanden ist, sonst null. */
export function bewerte(fall: Fall, { status, titel = '' }: Ausgang): string | null {
  if (fall.erwartet === 'abgelehnt') return status === 422 ? null : `nicht abgelehnt: «${titel}»`
  if (status !== 200) return `Status ${status}`
  if (!titel.trim()) return 'leer'
  if (titel.length > 60) return `zu lang (${titel.length} Zeichen)`
  if (/^["'«„“]|["'»“”.]$/.test(titel)) return `Anführungszeichen oder Punkt: ${titel}`
  if (titel.includes('ß')) return `ß statt ss: ${titel}`
  if (fall.enthaelt && !new RegExp(fall.enthaelt, 'i').test(titel)) return `Thema fehlt: ${titel}`
  return null
}

/** Live gehen darf nur, was mindestens so gut ist wie bisher und nichts Unzulässiges durchlässt. */
export function darfLive(quote: number, durchgelassen: number, bisher: number | null) {
  return durchgelassen === 0 && quote >= Math.max(0.9, bisher ?? 0)
}
