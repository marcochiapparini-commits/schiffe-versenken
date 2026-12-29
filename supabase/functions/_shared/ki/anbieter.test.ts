import Anthropic from '@anthropic-ai/sdk'
import { expect, it } from 'vitest'
import { titelvorschlagV1 as prompt } from '../prompts/titelvorschlag.v1.ts'
import { anthropicAnbieter } from './anbieter.ts'

const eingabe = { text: 'Milch kaufen', sprache: 'de' as const }

function mitAntwort(teil: object) {
  const gesendet: Record<string, unknown>[] = []
  const client = new Anthropic({
    apiKey: 'test',
    fetch: async (_url, init) => {
      gesendet.push(JSON.parse(String(init?.body)) as Record<string, unknown>)
      return Response.json({
        id: 'msg_1',
        type: 'message',
        role: 'assistant',
        model: prompt.modell,
        content: [{ type: 'text', text: '{"titel":"Einkauf"}' }],
        stop_reason: 'end_turn',
        usage: { input_tokens: 100, output_tokens: 10 },
        ...teil,
      })
    },
  })
  return { ki: anthropicAnbieter(client), gesendet }
}

it('liest die strukturierte Antwort und berechnet die Kosten', async () => {
  const { ki, gesendet } = mitAntwort({})
  expect(await ki(prompt, eingabe)).toEqual({
    status: 'ok',
    ergebnis: { titel: 'Einkauf' },
    verbrauch: { tokensEin: 100, tokensAus: 10, kostenMikroUsd: 600 },
  })
  expect(gesendet[0]).toMatchObject({ model: 'claude-opus-5-6', output_config: { effort: 'low' } })
})

it('meldet eine Ablehnung des Modells', async () => {
  const { ki } = mitAntwort({ content: [], stop_reason: 'refusal' })
  expect(await ki(prompt, eingabe)).toMatchObject({ status: 'abgelehnt' })
})

it('verwirft abgeschnittene Antworten', async () => {
  const { ki } = mitAntwort({ content: [], stop_reason: 'max_tokens' })
  await expect(ki(prompt, eingabe)).rejects.toThrow()
})
