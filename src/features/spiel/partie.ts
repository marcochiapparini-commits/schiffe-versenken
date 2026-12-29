import type { Schiff, Sicht } from './regeln'

/** Die Oberfläche kennt nur diese Schnittstelle, nicht ob Computer oder Server dahinter steht. */
export interface Partie {
  stand(): Promise<Sicht>
  aufstellen(schiffe: Schiff[]): Promise<Sicht>
  schiessen(feld: number): Promise<Sicht>
  /** Nochmals gegen dieselbe Person. Die neue Runde beginnt, sobald beide wollen. */
  revanche?(): Promise<Sicht>
  /** Meldet jeden neuen Stand, bis die zurückgegebene Funktion aufgerufen wird. */
  beobachte(melde: (sicht: Sicht) => void, fehler: (grund: unknown) => void): () => void
}

export type PartieFehlerArt =
  'nicht_gefunden' | 'voll' | 'ausgelastet' | 'ungueltig' | 'nicht_erlaubt'
const arten: string[] = [
  'nicht_gefunden',
  'voll',
  'ausgelastet',
  'ungueltig',
  'nicht_erlaubt',
] satisfies PartieFehlerArt[]

export class PartieFehler extends Error {
  readonly art: PartieFehlerArt
  constructor(art: PartieFehlerArt) {
    super(art)
    this.art = art
  }
}

/** Bekannte Meldungen des Servers in PartieFehler übersetzen, alles andere unverändert lassen. */
export function alsPartieFehler(grund: { message: string }) {
  return arten.includes(grund.message) ? new PartieFehler(grund.message as PartieFehlerArt) : grund
}
