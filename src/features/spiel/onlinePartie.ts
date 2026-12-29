import type { Json } from '@/services/database.types'
import { backend } from '@/services/supabase'
import { meldeFehler } from '@/services/ueberwachung'
import { alsPartieFehler, PartieFehler, type Partie } from './partie'
import type { Sicht } from './regeln'

const SCHLUESSEL = 'partie-online'
const ABFRAGE_ALLE_MS = 5000

/** Das Token beweist dem Server, wer von beiden wir sind. Es verlässt dieses Handy nur dorthin. */
export interface Zugang {
  id: string
  code: string
  token: string
}

export function gespeicherterZugang(): Zugang | null {
  try {
    return JSON.parse(localStorage.getItem(SCHLUESSEL) ?? 'null') as Zugang | null
  } catch {
    return null
  }
}

/** Beendet die Partie hier sofort und sagt es der anderen Person, soweit die Verbindung reicht. */
export async function verlasseOnlinePartie({ id, token }: Zugang) {
  localStorage.removeItem(SCHLUESSEL)
  const { error } = await backend().rpc('spiel_verlassen', { p_id: id, p_token: token })
  if (error && !(alsPartieFehler(error) instanceof PartieFehler)) meldeFehler(error)
}

async function rufe(
  anfrage: PromiseLike<{ data: Json | null; error: { message: string } | null }>,
): Promise<Sicht & { id: string; code: string }> {
  const { data, error } = await anfrage
  if (error) throw alsPartieFehler(error)
  return data as unknown as Sicht & { id: string; code: string }
}

function merke({ id, code }: { id: string; code: string }, token: string): Zugang {
  const zugang = { id, code, token }
  localStorage.setItem(SCHLUESSEL, JSON.stringify(zugang))
  return zugang
}

export async function erstelleOnlinePartie() {
  const token = crypto.randomUUID()
  return merke(await rufe(backend().rpc('spiel_erstellen', { p_token: token })), token)
}

export async function tritt(code: string, token: string) {
  return merke(
    await rufe(backend().rpc('spiel_beitreten', { p_code: code, p_token: token })),
    token,
  )
}

export function onlinePartie({ id, token }: Zugang): Partie {
  const zugriff = { p_id: id, p_token: token }
  const stand = () => rufe(backend().rpc('spiel_stand', zugriff))
  return {
    stand,
    aufstellen: (schiffe) =>
      rufe(
        backend().rpc('spiel_aufstellen', { ...zugriff, p_schiffe: schiffe as unknown as Json }),
      ),
    schiessen: (feld) => rufe(backend().rpc('spiel_schiessen', { ...zugriff, p_feld: feld })),
    revanche: () => rufe(backend().rpc('spiel_revanche', zugriff)),
    beobachte(melde, fehler) {
      let aktiv = true
      const hole = () => {
        if (document.visibilityState === 'hidden') return
        stand().then(
          (sicht) => aktiv && melde(sicht),
          // Netzfehler sind unterwegs normal, der nächste Versuch folgt gleich.
          (grund: unknown) => aktiv && grund instanceof PartieFehler && fehler(grund),
        )
      }
      // Der Server schickt nur ein Zeichen, dass es Neues gibt. Die Abfrage im Takt hilft,
      // wenn die Verbindung im Hintergrund unbemerkt abgerissen ist.
      const kanal = backend()
        .channel(`partie:${id}`)
        .on('broadcast', { event: 'stand' }, hole)
        .subscribe()
      const takt = setInterval(hole, ABFRAGE_ALLE_MS)
      document.addEventListener('visibilitychange', hole)
      window.addEventListener('online', hole)
      return () => {
        aktiv = false
        clearInterval(takt)
        document.removeEventListener('visibilitychange', hole)
        window.removeEventListener('online', hole)
        void backend().removeChannel(kanal)
      }
    },
  }
}
