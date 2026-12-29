import { existsSync } from 'node:fs'
import { expect, it } from 'vitest'
import { dokumente, findeMaengel, pflichtdokumente } from './stufen.ts'

const alles = (inhalt: string) => () => inhalt

it('verlangt 2, 8 und 16 Dokumente', () => {
  expect((['S', 'M', 'L'] as const).map((s) => pflichtdokumente(s).length)).toEqual([2, 8, 16])
})

it('hat zu jedem Dokument eine Vorlage', () => {
  expect(dokumente.filter((d) => !existsSync(`docs/vorlagen/${d.datei}`))).toEqual([])
})

it('meldet fehlende Dokumente', () => {
  const maengel = findeMaengel({ name: 'x', stufe: 'S', phase: 0 }, () => null)
  expect(maengel).toHaveLength(2)
})

it('verlangt ausgefüllte Dokumente erst nach der zuständigen Phase', () => {
  const offen = alles('[AUSFÜLLEN: Problem]')
  expect(findeMaengel({ name: 'x', stufe: 'S', phase: 0 }, offen)).toEqual([])
  expect(findeMaengel({ name: 'x', stufe: 'S', phase: 4 }, offen)).toHaveLength(2)
})

it('kennt auf Stufe S nur die Phasen 0, 4 und 8', () => {
  expect(findeMaengel({ name: 'x', stufe: 'S', phase: 2 }, alles('fertig'))).toHaveLength(1)
})
