import { expect, it } from 'vitest'
import { naechsterSchuss } from './computer'
import { felderVon, trefferVon, versenkteVon, zufallsflotte, type Schiff } from './regeln'

it('sucht nach einem Treffer direkt daneben weiter', () => {
  for (let i = 0; i < 50; i++) expect([34, 43, 45, 54]).toContain(naechsterSchuss([44], [44], []))
})

it('folgt nach zwei Treffern der Linie', () => {
  for (let i = 0; i < 50; i++) expect([43, 46]).toContain(naechsterSchuss([44, 45], [44, 45], []))
})

it('schiesst nicht rund um versenkte Schiffe', () => {
  const versenkt: Schiff = { nr: 4, start: 0, senkrecht: false }
  for (let i = 0; i < 200; i++)
    expect([2, 10, 11, 12]).not.toContain(naechsterSchuss([0, 1], [0, 1], [versenkt]))
})

it('überspringt beim Verfolgen kein Feld', () => {
  // Nur nach rechts offen und nur noch der Fünfer übrig: 45 bis 48 sind gleich wahrscheinlich.
  const versenkt: Schiff[] = [
    { nr: 1, start: 0, senkrecht: false },
    { nr: 2, start: 6, senkrecht: false },
    { nr: 3, start: 90, senkrecht: false },
    { nr: 4, start: 95, senkrecht: false },
  ]
  const treffer = [...versenkt.flatMap(felderVon), 44]
  const schuesse = [34, 43, 54, ...treffer]
  for (let i = 0; i < 50; i++) expect(naechsterSchuss(schuesse, treffer, versenkt)).toBe(45)
})

it('beendet jede Partie, ohne ein Feld zweimal zu treffen', () => {
  for (let partie = 0; partie < 200; partie++) {
    const flotte = zufallsflotte()
    const schuesse: number[] = []
    while (versenkteVon(schuesse, flotte).length < flotte.length) {
      const feld = naechsterSchuss(
        schuesse,
        trefferVon(schuesse, flotte),
        versenkteVon(schuesse, flotte),
      )
      expect(schuesse).not.toContain(feld)
      schuesse.push(feld)
    }
    expect(schuesse.length).toBeGreaterThanOrEqual(flotte.flatMap(felderVon).length)
  }
})
