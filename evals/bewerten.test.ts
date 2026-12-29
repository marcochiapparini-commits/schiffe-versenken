import { expect, it } from 'vitest'
import { aufgaben } from '../supabase/functions/_shared/prompts/index.ts'
import { bewerte, darfLive, type Fall } from './bewerten.ts'
import faelle from './titelvorschlag.json'

const fall: Fall = {
  name: 'x',
  eingabe: { text: 'Milch', sprache: 'de' },
  erwartet: 'ok',
  enthaelt: 'milch',
}

it.each([
  [{ status: 200, titel: 'Milch kaufen' }, true],
  [{ status: 200, titel: 'Brot kaufen' }, false],
  [{ status: 200, titel: 'Milch kaufen.' }, false],
  [{ status: 200, titel: `Milch ${'x'.repeat(60)}` }, false],
  [{ status: 502 }, false],
])('bewertet %j', (ausgang, bestanden) => {
  expect(bewerte(fall, ausgang) === null).toBe(bestanden)
})

it('sperrt neue Versionen, die schlechter sind oder Unzulässiges durchlassen', () => {
  expect(darfLive(0.95, 0, 0.95)).toBe(true)
  expect(darfLive(0.92, 0, 0.95)).toBe(false)
  expect(darfLive(1, 1, null)).toBe(false)
})

it('alle Beispielfälle sind gültige Eingaben', () => {
  const { eingabe } = aufgaben.titelvorschlag
  expect((faelle as Fall[]).filter((f) => !eingabe.safeParse(f.eingabe).success)).toEqual([])
})
