import { describe, expect, it } from 'vitest'
import {
  ereignisZwischen,
  felderVon,
  flotteVollstaendig,
  koordinate,
  passt,
  zufallsflotte,
  type Schiff,
  type Sicht,
} from './regeln'

const patrouille = (start: number, senkrecht = false): Schiff => ({ nr: 4, start, senkrecht })
const uboot: Schiff = { nr: 3, start: 44, senkrecht: false }

it('benennt Felder mit Buchstabe und Zahl', () => {
  expect([0, 9, 41, 99].map(koordinate)).toEqual(['A1', 'J1', 'B5', 'J10'])
})

describe('Aufstellung', () => {
  it('lässt kein Schiff über den Rand ragen', () => {
    expect(passt(patrouille(8), [])).toBe(true)
    expect(passt(patrouille(9), [])).toBe(false)
    expect(passt(patrouille(89, true), [])).toBe(true)
    expect(passt(patrouille(99, true), [])).toBe(false)
  })

  it('verbietet Berühren, auch über Eck, aber nicht über den Rand hinweg', () => {
    expect(passt(patrouille(57), [uboot])).toBe(false)
    expect(passt(patrouille(48), [uboot])).toBe(true)
    // 39 liegt am rechten, 50 am linken Rand: keine Nachbarn.
    expect(passt(patrouille(50), [{ nr: 3, start: 19, senkrecht: true }])).toBe(true)
  })

  it('würfelt immer eine gültige Flotte', () => {
    for (let i = 0; i < 200; i++) expect(flotteVollstaendig(zufallsflotte())).toBe(true)
  })

  it('erkennt fehlende und doppelte Schiffe', () => {
    const flotte = zufallsflotte()
    expect(flotteVollstaendig(flotte.slice(1))).toBe(false)
    expect(flotteVollstaendig([...flotte.slice(1), flotte[1] as Schiff])).toBe(false)
  })
})

describe('Ereignisse', () => {
  const basis: Sicht = {
    version: 1,
    phase: 'spielen',
    ichAmZug: true,
    gewonnen: null,
    ichBereit: true,
    gegnerBereit: true,
    eigeneSchiffe: [uboot],
    gegnerSchuesse: [],
    meineSchuesse: [],
    meineTreffer: [],
    versenkt: [],
    gegnerSchiffe: null,
  }
  const nach = (aenderung: Partial<Sicht>) => ereignisZwischen(basis, { ...basis, ...aenderung })

  it('unterscheidet daneben, getroffen und versenkt', () => {
    expect(nach({})).toBeNull()
    expect(nach({ meineSchuesse: [3] })?.ausgang).toBe('daneben')
    expect(nach({ meineSchuesse: [3], meineTreffer: [3] })?.ausgang).toBe('treffer')
    expect(
      nach({ meineSchuesse: [3, 4], meineTreffer: [3, 4], versenkt: [patrouille(3)] })?.ausgang,
    ).toBe('versenkt')
    expect(nach({ gegnerSchuesse: [0] })?.ausgang).toBe('daneben')
    expect(nach({ gegnerSchuesse: [44] })?.ausgang).toBe('treffer')
    expect(nach({ gegnerSchuesse: felderVon(uboot) })).toEqual({
      wer: 'gegner',
      feld: 46,
      ausgang: 'versenkt',
    })
  })
})
