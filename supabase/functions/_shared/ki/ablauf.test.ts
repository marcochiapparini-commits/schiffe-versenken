import { beforeEach, expect, it, vi } from 'vitest'
import { bearbeite, type Konto } from './ablauf.ts'
import type { KiAnbieter } from './anbieter.ts'

const verbrauch = { kostenMikroUsd: 10, tokensEin: 5, tokensAus: 1 }
const anfrage = { aufgabe: 'titelvorschlag', eingabe: { text: 'Milch kaufen', sprache: 'de' } }

/** Antwortet auf Moderationsaufrufe der Reihe nach mit `urteile`. */
function attrappe(urteile: boolean[] = [true, true]) {
  const aufruf = vi.fn(async (prompt: { id: string }) =>
    prompt.id === 'moderation'
      ? { status: 'ok', ergebnis: { erlaubt: urteile.shift() ?? false }, verbrauch }
      : { status: 'ok', ergebnis: { titel: 'Einkauf' }, verbrauch },
  )
  return { aufruf, ki: aufruf as unknown as KiAnbieter }
}

const konto = {
  hatEingewilligt: vi.fn<Konto['hatEingewilligt']>(),
  reserviere: vi.fn<Konto['reserviere']>(),
  rechneAb: vi.fn<Konto['rechneAb']>(),
}
beforeEach(() => {
  vi.resetAllMocks()
  konto.hatEingewilligt.mockResolvedValue(true)
  konto.reserviere.mockResolvedValue('r1')
})

it('liefert das Ergebnis und rechnet alle drei Aufrufe ab', async () => {
  const { ki } = attrappe()
  expect(await bearbeite(anfrage, ki, konto)).toEqual({
    status: 200,
    ergebnis: { titel: 'Einkauf' },
  })
  expect(konto.reserviere).toHaveBeenCalledWith(
    'titelvorschlag.v1',
    'claude-opus-5-6',
    expect.any(Number),
  )
  expect(konto.rechneAb).toHaveBeenCalledWith('r1', 'ok', {
    kostenMikroUsd: 30,
    tokensEin: 15,
    tokensAus: 3,
  })
})

it.each([null, { aufgabe: 'toString' }, { ...anfrage, eingabe: { text: '', sprache: 'de' } }])(
  'weist ungültige Anfragen ohne KI-Aufruf ab: %j',
  async (schlecht) => {
    const { ki, aufruf } = attrappe()
    expect(await bearbeite(schlecht, ki, konto)).toMatchObject({ status: 400 })
    expect(aufruf).not.toHaveBeenCalled()
  },
)

it('sendet ohne Einwilligung nichts an den Anbieter', async () => {
  konto.hatEingewilligt.mockResolvedValue(false)
  const { ki, aufruf } = attrappe()
  expect(await bearbeite(anfrage, ki, konto)).toMatchObject({ status: 403 })
  expect(aufruf).not.toHaveBeenCalled()
})

it('ruft die KI nicht auf, wenn das Limit erreicht ist', async () => {
  konto.reserviere.mockResolvedValue(null)
  const { ki, aufruf } = attrappe()
  expect(await bearbeite(anfrage, ki, konto)).toMatchObject({ status: 429 })
  expect(aufruf).not.toHaveBeenCalled()
})

it('erzeugt nichts, wenn die Eingabe unzulässig ist', async () => {
  const { ki, aufruf } = attrappe([false])
  expect(await bearbeite(anfrage, ki, konto)).toMatchObject({ status: 422 })
  expect(aufruf).toHaveBeenCalledTimes(1)
})

it('gibt eine unzulässige Ausgabe nicht weiter', async () => {
  const { ki } = attrappe([true, false])
  const resultat = await bearbeite(anfrage, ki, konto)
  expect(resultat).toEqual({ status: 422, fehler: 'inhalt_abgelehnt' })
  expect(konto.rechneAb).toHaveBeenCalledWith('r1', 'abgelehnt', expect.anything())
})

it('lässt bei einem Ausfall die Reservation stehen und protokolliert keinen Nutzertext', async () => {
  const protokoll = vi.spyOn(console, 'error').mockImplementation(() => {})
  const ki = vi.fn().mockRejectedValue(new Error('Milch kaufen')) as unknown as KiAnbieter
  expect(await bearbeite(anfrage, ki, konto)).toMatchObject({ status: 502 })
  expect(konto.rechneAb).toHaveBeenCalledWith('r1', 'fehler')
  expect(JSON.stringify(protokoll.mock.calls)).not.toContain('Milch')
})
