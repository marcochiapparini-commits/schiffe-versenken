import type { z } from 'zod'

/**
 * Ein Prompt ist eine unveränderliche, versionierte Datei. Für eine Änderung die Datei kopieren
 * (…v2.ts), Evals ausführen und erst danach in index.ts umstellen.
 */
export interface Prompt<Eingabe extends z.ZodType, Ausgabe extends z.ZodType> {
  id: string
  version: number
  modell: string
  aufwand: 'low' | 'medium' | 'high'
  /** Obergrenze inklusive Denk-Tokens. Bestimmt auch den reservierten Höchstbetrag. */
  maxTokens: number
  eingabe: Eingabe
  ausgabe: Ausgabe
  system: string
  nutzertext: (eingabe: z.infer<Eingabe>) => string
}

export function definierePrompt<E extends z.ZodType, A extends z.ZodType>(prompt: Prompt<E, A>) {
  return prompt
}

export const promptName = (prompt: { id: string; version: number }) =>
  `${prompt.id}.v${prompt.version}`
