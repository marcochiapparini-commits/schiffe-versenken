import { expect, it } from 'vitest'
import de from './de.json'
import en from './en.json'

function schluessel(objekt: object, pfad = ''): string[] {
  return Object.entries(objekt).flatMap(([name, wert]) =>
    typeof wert === 'object' ? schluessel(wert as object, `${pfad}${name}.`) : [`${pfad}${name}`],
  )
}

it('jede Sprache hat dieselben Texte', () => {
  expect(schluessel(en).sort()).toEqual(schluessel(de).sort())
})
