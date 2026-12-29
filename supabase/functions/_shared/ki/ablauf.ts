import { aufgaben, moderation, type Aufgabe } from '../prompts/index.ts'
import { promptName } from '../prompts/typen.ts'
import { hoechstkostenVon, type KiAnbieter, type Verbrauch } from './anbieter.ts'

/** Zugriff auf Einwilligung und Verbrauch; in Tests durch eine Attrappe ersetzt. */
export interface Konto {
  hatEingewilligt(): Promise<boolean>
  /** Liefert null, wenn Tageskontingent oder Monatsbudget erreicht ist. */
  reserviere(prompt: string, modell: string, hoechstkosten: number): Promise<string | null>
  rechneAb(id: string, status: 'ok' | 'abgelehnt' | 'fehler', verbrauch?: Verbrauch): Promise<void>
}

export type Resultat =
  { status: 200; ergebnis: unknown } | { status: 400 | 403 | 422 | 429 | 502; fehler: string }

const plus = (a: Verbrauch, b: Verbrauch): Verbrauch => ({
  kostenMikroUsd: a.kostenMikroUsd + b.kostenMikroUsd,
  tokensEin: a.tokensEin + b.tokensEin,
  tokensAus: a.tokensAus + b.tokensAus,
})

/** Eingabe prüfen → Einwilligung → Limit reservieren → moderieren → erzeugen → moderieren. */
export async function bearbeite(anfrage: unknown, ki: KiAnbieter, konto: Konto): Promise<Resultat> {
  const { aufgabe, eingabe: roh } = (anfrage ?? {}) as { aufgabe?: unknown; eingabe?: unknown }
  if (typeof aufgabe !== 'string' || !Object.hasOwn(aufgaben, aufgabe)) {
    return { status: 400, fehler: 'unbekannte_aufgabe' }
  }
  const prompt = aufgaben[aufgabe as Aufgabe]
  const geprueft = prompt.eingabe.safeParse(roh)
  if (!geprueft.success) return { status: 400, fehler: 'ungueltige_eingabe' }
  const eingabe = geprueft.data

  if (!(await konto.hatEingewilligt())) return { status: 403, fehler: 'einwilligung_fehlt' }

  const nutzertext = prompt.nutzertext(eingabe)
  const hoechstens =
    hoechstkostenVon(prompt, nutzertext) +
    hoechstkostenVon(moderation, nutzertext) +
    // Die Ausgabe ist höchstens so lang wie maxTokens; vier Zeichen pro Token als Obergrenze.
    hoechstkostenVon(moderation, ' '.repeat(prompt.maxTokens * 4))
  const id = await konto.reserviere(promptName(prompt), prompt.modell, hoechstens)
  if (!id) return { status: 429, fehler: 'limit_erreicht' }

  try {
    let verbrauch: Verbrauch = { kostenMikroUsd: 0, tokensEin: 0, tokensAus: 0 }
    const erlaubt = async (text: string) => {
      const pruefung = await ki(moderation, { text })
      verbrauch = plus(verbrauch, pruefung.verbrauch)
      return pruefung.status === 'ok' && pruefung.ergebnis.erlaubt
    }
    const lehneAb = async (): Promise<Resultat> => {
      await konto.rechneAb(id, 'abgelehnt', verbrauch)
      return { status: 422, fehler: 'inhalt_abgelehnt' }
    }

    if (!(await erlaubt(nutzertext))) return await lehneAb()
    const antwort = await ki(prompt, eingabe)
    verbrauch = plus(verbrauch, antwort.verbrauch)
    if (antwort.status !== 'ok') return await lehneAb()
    if (!(await erlaubt(JSON.stringify(antwort.ergebnis)))) return await lehneAb()

    await konto.rechneAb(id, 'ok', verbrauch)
    return { status: 200, ergebnis: antwort.ergebnis }
  } catch (fehler) {
    // Nur die Art des Fehlers protokollieren, nie Nutzertexte. Der reservierte Höchstbetrag
    // bleibt stehen, weil unklar ist, was der Anbieter verrechnet hat.
    console.error('KI-Aufruf fehlgeschlagen', fehler instanceof Error ? fehler.name : 'unbekannt')
    await konto.rechneAb(id, 'fehler')
    return { status: 502, fehler: 'ki_nicht_verfuegbar' }
  }
}
