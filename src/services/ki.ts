import { FunctionsHttpError } from '@supabase/supabase-js'
import { backend } from './supabase'

export type KiFehlerArt = 'einwilligung' | 'limit' | 'abgelehnt' | 'unbekannt'

const artNachStatus: Record<number, KiFehlerArt> = {
  403: 'einwilligung',
  422: 'abgelehnt',
  429: 'limit',
}

export class KiFehler extends Error {
  readonly art: KiFehlerArt
  constructor(art: KiFehlerArt) {
    super(art)
    this.art = art
  }
}

/** Schickt nur den Text; Prompt, Modell und Limits liegen in der Edge Function. */
export async function schlageTitelVor(text: string, sprache: string): Promise<string> {
  const { data, error } = await backend().functions.invoke<{ ergebnis: { titel: string } }>('ki', {
    body: { aufgabe: 'titelvorschlag', eingabe: { text, sprache } },
  })
  if (error instanceof FunctionsHttpError) {
    throw new KiFehler(artNachStatus[(error.context as Response).status] ?? 'unbekannt')
  }
  if (error || !data) throw new KiFehler('unbekannt')
  return data.ergebnis.titel
}

export async function leseKiEinwilligung(): Promise<boolean> {
  const { data, error } = await backend().from('profile').select('ki_einwilligung_am').single()
  if (error) throw error
  return data.ki_einwilligung_am !== null
}

export async function setzeKiEinwilligung(nutzerId: string, erlaubt: boolean) {
  const { error } = await backend()
    .from('profile')
    .update({ ki_einwilligung_am: erlaubt ? new Date().toISOString() : null })
    .eq('id', nutzerId)
  if (error) throw error
}
