import { expect, it } from 'vitest'
import { leseEnv } from './env'

const url = 'https://beispiel.supabase.co'

it('läuft ohne Angaben im Modus ohne Backend', () => {
  expect(leseEnv({ VITE_SUPABASE_URL: '' }).VITE_SUPABASE_URL).toBeUndefined()
})

it('lehnt geheime Schlüssel im Browser ab', () => {
  expect(() =>
    leseEnv({ VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_abc' }),
  ).toThrow(/geheimer Schlüssel/)
})

it('verlangt URL und Schlüssel gemeinsam', () => {
  expect(() => leseEnv({ VITE_SUPABASE_URL: url })).toThrow(/nur zusammen/)
})
