/** Spielregeln ohne Oberfläche. Der Server prüft dieselben Regeln in supabase/migrations. */
export const GROESSE = 10
export const FELDER = GROESSE * GROESSE

/** Reihenfolge = Schiffsnummer, auch in der Datenbank. */
export const FLOTTE = [
  { art: 'traeger', laenge: 5 },
  { art: 'schlacht', laenge: 4 },
  { art: 'fregatte', laenge: 3 },
  { art: 'uboot', laenge: 3 },
  { art: 'patrouille', laenge: 2 },
] as const
export type SchiffArt = (typeof FLOTTE)[number]['art']
export type SchiffNr = 0 | 1 | 2 | 3 | 4
export const schiffNummern: SchiffNr[] = [0, 1, 2, 3, 4]

/** Ein Feld ist eine Zahl von 0 bis 99: Zeile * 10 + Spalte. */
export interface Schiff {
  nr: SchiffNr
  start: number
  senkrecht: boolean
}

export type Phase = 'warten' | 'aufstellen' | 'spielen' | 'fertig'

/** Alles, was ein Spieler sehen darf. Kommt online genau so vom Server. */
export interface Sicht {
  version: number
  phase: Phase
  ichAmZug: boolean
  gewonnen: boolean | null
  ichBereit: boolean
  gegnerBereit: boolean
  eigeneSchiffe: Schiff[]
  gegnerSchuesse: number[]
  meineSchuesse: number[]
  meineTreffer: number[]
  versenkt: Schiff[]
  /** Erst am Schluss bekannt. */
  gegnerSchiffe: Schiff[] | null
  /** Die andere Person hat das Spiel beendet. */
  gegnerWeg?: boolean
  /** Wer nochmals will. Nur zu zweit, der Computer ist immer bereit. */
  revanche?: { ich: boolean; gegner: boolean }
}

const zeile = (feld: number) => Math.floor(feld / GROESSE)
const spalte = (feld: number) => feld % GROESSE

/** Zum Beispiel «B5»: Buchstabe für die Spalte, Zahl für die Zeile. */
export const koordinate = (feld: number) =>
  `${String.fromCharCode(65 + spalte(feld))}${zeile(feld) + 1}`

export function felderVon({ nr, start, senkrecht }: Schiff): number[] {
  return Array.from({ length: FLOTTE[nr].laenge }, (_, i) => start + i * (senkrecht ? GROESSE : 1))
}

export function imFeld({ nr, start, senkrecht }: Schiff) {
  return (senkrecht ? zeile(start) : spalte(start)) + FLOTTE[nr].laenge <= GROESSE
}

/** Das Feld selbst und seine bis zu acht Nachbarn. */
export function umgebung(feld: number): number[] {
  const felder: number[] = []
  for (let z = zeile(feld) - 1; z <= zeile(feld) + 1; z++)
    for (let s = spalte(feld) - 1; s <= spalte(feld) + 1; s++)
      if (z >= 0 && z < GROESSE && s >= 0 && s < GROESSE) felder.push(z * GROESSE + s)
  return felder
}

/** Passt das Schiff zu den übrigen? Schiffe dürfen sich nicht berühren, auch nicht über Eck. */
export function passt(schiff: Schiff, andere: Schiff[]) {
  if (!imFeld(schiff)) return false
  const gesperrt = new Set(
    andere.filter((a) => a.nr !== schiff.nr).flatMap((a) => felderVon(a).flatMap(umgebung)),
  )
  return felderVon(schiff).every((feld) => !gesperrt.has(feld))
}

export function flotteVollstaendig(schiffe: Schiff[]) {
  return (
    schiffe.length === FLOTTE.length &&
    new Set(schiffe.map((s) => s.nr)).size === FLOTTE.length &&
    schiffe.every((s) => passt(s, schiffe))
  )
}

export function zufallsflotte(zufall: () => number = Math.random): Schiff[] {
  const schiffe: Schiff[] = []
  for (const nr of schiffNummern) {
    const plaetze: Schiff[] = []
    for (let start = 0; start < FELDER; start++)
      for (const senkrecht of [false, true]) {
        const schiff = { nr, start, senkrecht }
        if (passt(schiff, schiffe)) plaetze.push(schiff)
      }
    const gewaehlt = plaetze[Math.floor(zufall() * plaetze.length)]
    // Sehr selten verbauen die ersten Schiffe den Platz: dann von vorn.
    if (!gewaehlt) return zufallsflotte(zufall)
    schiffe.push(gewaehlt)
  }
  return schiffe
}

export const trefferVon = (schuesse: number[], schiffe: Schiff[]) => {
  const belegt = new Set(schiffe.flatMap(felderVon))
  return schuesse.filter((feld) => belegt.has(feld))
}

export const versenkteVon = (schuesse: number[], schiffe: Schiff[]) =>
  schiffe.filter((schiff) => felderVon(schiff).every((feld) => schuesse.includes(feld)))

export type Ausgang = 'daneben' | 'treffer' | 'versenkt'
export interface Ereignis {
  wer: 'ich' | 'gegner'
  feld: number
  ausgang: Ausgang
}

/** Was ist zwischen zwei Ständen passiert? Zählt nur den letzten Schuss, der des Gegners zuerst. */
export function ereignisZwischen(alt: Sicht, neu: Sicht): Ereignis | null {
  if (neu.gegnerSchuesse.length > alt.gegnerSchuesse.length) {
    const feld = neu.gegnerSchuesse.at(-1) as number
    const schiff = neu.eigeneSchiffe.find((s) => felderVon(s).includes(feld))
    const versenkt = schiff && versenkteVon(neu.gegnerSchuesse, [schiff]).length > 0
    return {
      wer: 'gegner',
      feld,
      ausgang: versenkt ? 'versenkt' : schiff ? 'treffer' : 'daneben',
    }
  }
  if (neu.meineSchuesse.length > alt.meineSchuesse.length) {
    const feld = neu.meineSchuesse.at(-1) as number
    const versenkt = neu.versenkt.some((s) => felderVon(s).includes(feld))
    const treffer = neu.meineTreffer.includes(feld)
    return { wer: 'ich', feld, ausgang: versenkt ? 'versenkt' : treffer ? 'treffer' : 'daneben' }
  }
  return null
}
