/** US-Dollar pro Million Tokens. Quelle: Preisseite von Anthropic, Stand Dezember 2026. */
const preise: Record<string, { ein: number; aus: number }> = {
  'claude-opus-5-6': { ein: 4, aus: 20 },
  // Gilt bis 100'000 Tokens pro Anfrage; längere Anfragen kosten mehr.
  'claude-haiku-5-5': { ein: 0.1, aus: 0.5 },
}

function preisVon(modell: string) {
  const preis = preise[modell]
  if (!preis) throw new Error(`Preis für ${modell} fehlt in kosten.ts`)
  return preis
}

/** Dollar pro Million Tokens entspricht Mikro-Dollar pro Token. */
export function kostenMikroUsd(modell: string, tokensEin: number, tokensAus: number) {
  const { ein, aus } = preisVon(modell)
  return Math.ceil(tokensEin * ein + tokensAus * aus)
}

/** Vorsichtige Schätzung: höchstens ein Token pro Zeichen plus Zuschlag für das Ausgabeschema. */
export function hoechstkosten(modell: string, zeichen: number, maxTokens: number) {
  return kostenMikroUsd(modell, zeichen + 1000, maxTokens)
}
