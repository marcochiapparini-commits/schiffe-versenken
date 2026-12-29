import type Anthropic from '@anthropic-ai/sdk'
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod'
import type { z } from 'zod'
import type { Prompt } from '../prompts/typen.ts'
import { hoechstkosten, kostenMikroUsd } from './kosten.ts'

export interface Verbrauch {
  kostenMikroUsd: number
  tokensEin: number
  tokensAus: number
}

export type Antwort<T> = { verbrauch: Verbrauch } & (
  { status: 'ok'; ergebnis: T } | { status: 'abgelehnt' }
)

/** Einzige Stelle, die den KI-Anbieter kennt. Für einen Wechsel nur diese Datei ersetzen. */
export type KiAnbieter = <E extends z.ZodType, A extends z.ZodType>(
  prompt: Prompt<E, A>,
  eingabe: z.infer<E>,
) => Promise<Antwort<z.infer<A>>>

export const hoechstkostenVon = (prompt: Prompt<z.ZodType, z.ZodType>, nutzertext: string) =>
  hoechstkosten(prompt.modell, prompt.system.length + nutzertext.length, prompt.maxTokens)

export function anthropicAnbieter(client: Anthropic): KiAnbieter {
  return async (prompt, eingabe) => {
    const nutzertext = prompt.nutzertext(eingabe)
    const antwort = await client.beta.messages.parse(
      {
        model: prompt.modell,
        max_tokens: prompt.maxTokens,
        system: prompt.system,
        messages: [{ role: 'user', content: nutzertext }],
        output_config: { effort: prompt.aufwand, format: betaZodOutputFormat(prompt.ausgabe) },
        // Lehnt das Modell aus Sicherheitsgründen ab, versucht es der Anbieter mit einem Ersatz.
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
      },
      { timeout: 25_000, maxRetries: 1 },
    )

    const tokensEin = antwort.usage.input_tokens
    const tokensAus = antwort.usage.output_tokens
    const ersatzLief = antwort.usage.iterations?.some((i) => i.type === 'fallback_message')
    const verbrauch = {
      tokensEin,
      tokensAus,
      // Ein Ersatzmodell hat eigene Preise: dann vorsichtig den Höchstbetrag verbuchen.
      kostenMikroUsd: ersatzLief
        ? hoechstkostenVon(prompt, nutzertext)
        : kostenMikroUsd(prompt.modell, tokensEin, tokensAus),
    }

    if (antwort.stop_reason === 'refusal') return { status: 'abgelehnt', verbrauch }
    if (antwort.stop_reason !== 'end_turn' || antwort.parsed_output == null) {
      throw new Error(`Keine brauchbare Antwort: ${antwort.stop_reason}`)
    }
    return { status: 'ok', ergebnis: antwort.parsed_output, verbrauch }
  }
}
