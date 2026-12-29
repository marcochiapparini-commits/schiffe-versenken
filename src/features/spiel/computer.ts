import { FELDER, felderVon, GROESSE, imFeld, schiffNummern, umgebung, type Schiff } from './regeln'

/**
 * Wählt den nächsten Schuss des Computers. Er kennt nur, was auch ein Mensch wüsste:
 * eigene Schüsse, Treffer und versenkte Schiffe.
 *
 * Er zählt für jedes Feld, wie viele der verbleibenden Schiffe dort noch liegen könnten.
 * Gibt es ein angeschossenes Schiff, zählen nur Lagen, die alle offenen Treffer erklären.
 */
export function naechsterSchuss(
  schuesse: number[],
  treffer: number[],
  versenkt: Schiff[],
  zufall: () => number = Math.random,
): number {
  const versenkteFelder = new Set(versenkt.flatMap(felderVon))
  const offen = treffer.filter((feld) => !versenkteFelder.has(feld))
  const beschossen = new Set(schuesse)
  // Um ein versenktes Schiff herum kann keines liegen.
  const leer = new Set([
    ...schuesse.filter((feld) => !treffer.includes(feld)),
    ...[...versenkteFelder].flatMap(umgebung),
  ])

  const gewicht = new Map<number, number>()
  for (const nr of schiffNummern) {
    if (versenkt.some((s) => s.nr === nr)) continue
    for (let start = 0; start < FELDER; start++)
      for (const senkrecht of [false, true]) {
        const schiff = { nr, start, senkrecht }
        if (!imFeld(schiff)) continue
        const felder = felderVon(schiff)
        if (felder.some((f) => leer.has(f)) || !offen.every((f) => felder.includes(f))) continue
        // Beim Verfolgen kein Feld überspringen: Dahinter könnte schon das nächste Schiff liegen.
        const schritt = senkrecht ? GROESSE : 1
        const nahe = (f: number) => offen.some((o) => Math.abs(o - f) === schritt)
        for (const f of felder)
          if (!beschossen.has(f) && (offen.length === 0 || nahe(f)))
            gewicht.set(f, (gewicht.get(f) ?? 0) + 1)
      }
  }

  // Beim Suchen bewusst nicht immer das beste Feld: Sonst schiesst er jedes Mal gleich.
  const schwelle = Math.max(...gewicht.values()) * (offen.length > 0 ? 1 : 0.6)
  const auswahl = [...gewicht].filter(([, wert]) => wert >= schwelle).map(([feld]) => feld)
  const feld = auswahl[Math.floor(zufall() * auswahl.length)]
  if (feld === undefined) throw new Error('Kein Feld mehr frei')
  return feld
}
