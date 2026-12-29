import { useCallback, useEffect, useRef, useState } from 'react'
import { meldeFehler } from '@/services/ueberwachung'
import { spieleGeraeusch } from './geraeusche'
import { PartieFehler, type Partie } from './partie'
import { ereignisZwischen, type Ereignis, type Sicht } from './regeln'

/** Hält den neuesten Stand einer Partie und spielt die Geräusche dazu. */
export function usePartie(partie: Partie) {
  const [sicht, setSicht] = useState<Sicht | null>(null)
  const [ereignis, setEreignis] = useState<Ereignis | null>(null)
  const [ladefehler, setLadefehler] = useState<unknown>(null)
  const [aktionsfehler, setAktionsfehler] = useState(false)
  const [beschaeftigt, setBeschaeftigt] = useState(false)
  const letzte = useRef<Sicht | null>(null)

  const uebernimm = useCallback((neu: Sicht) => {
    const alt = letzte.current
    // Antworten können sich überholen: Ein älterer Stand ersetzt nie einen neueren.
    if (alt && neu.version <= alt.version) return
    letzte.current = neu
    setSicht(neu)
    setLadefehler(null)
    // Neue Runde nach einer Revanche: Der letzte Schuss gehört zur alten.
    if (!neu.ichBereit) setEreignis(null)
    const passiert = alt && ereignisZwischen(alt, neu)
    if (passiert) {
      setEreignis(passiert)
      spieleGeraeusch(passiert.ausgang)
    }
  }, [])

  const lade = useCallback(() => {
    partie.stand().then(uebernimm, (grund: unknown) => {
      if (!(grund instanceof PartieFehler)) meldeFehler(grund)
      setLadefehler(grund)
    })
  }, [partie, uebernimm])

  useEffect(() => {
    lade()
    return partie.beobachte(uebernimm, setLadefehler)
  }, [partie, lade, uebernimm])

  async function fuehreAus(aktion: Promise<Sicht>) {
    setBeschaeftigt(true)
    setAktionsfehler(false)
    try {
      uebernimm(await aktion)
    } catch (grund) {
      if (!(grund instanceof PartieFehler)) meldeFehler(grund)
      setAktionsfehler(true)
      // Vielleicht kam der Zug trotzdem an: den wahren Stand holen.
      lade()
    } finally {
      setBeschaeftigt(false)
    }
  }

  return { sicht, ereignis, ladefehler, aktionsfehler, beschaeftigt, lade, fuehreAus }
}
