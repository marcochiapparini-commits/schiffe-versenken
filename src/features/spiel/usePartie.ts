import { useCallback, useEffect, useRef, useState } from 'react'
import { meldeFehler } from '@/services/ueberwachung'
import { FLUGZEIT } from './Flug'
import { spieleGeraeusch } from './geraeusche'
import { PartieFehler, type Partie } from './partie'
import { ereignisZwischen, type Ereignis, type Sicht } from './regeln'

/** Im Hintergrund und bei reduzierter Bewegung kommt das Ergebnis sofort, ohne Flug. */
const zeigtFlug = () =>
  !document.hidden && !window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Hält den neuesten Stand einer Partie und spielt die Geräusche dazu. */
export function usePartie(partie: Partie) {
  const [sicht, setSicht] = useState<Sicht | null>(null)
  const [ereignis, setEreignis] = useState<Ereignis | null>(null)
  const [ladefehler, setLadefehler] = useState<unknown>(null)
  const [aktionsfehler, setAktionsfehler] = useState(false)
  const [beschaeftigt, setBeschaeftigt] = useState(false)
  const [flug, setFlug] = useState<Pick<Ereignis, 'wer' | 'feld'> | null>(null)
  /** Neuester bekannter Stand. Der gezeigte hinkt nach, solange eine Kugel fliegt. */
  const letzte = useRef<Sicht | null>(null)
  const gezeigt = useRef<Sicht | null>(null)
  const wartend = useRef<Sicht[]>([])
  const landung = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const uebernimm = useCallback((neu: Sicht) => {
    const alt = letzte.current
    // Antworten können sich überholen: Ein älterer Stand ersetzt nie einen neueren.
    if (alt && neu.version <= alt.version) return
    letzte.current = neu
    setLadefehler(null)
    wartend.current.push(neu)
    if (landung.current === undefined) zeigeNaechsten()

    function zeigeNaechsten() {
      const stand = wartend.current.shift()
      if (!stand) return
      const passiert = gezeigt.current && ereignisZwischen(gezeigt.current, stand)
      const lande = () => {
        landung.current = undefined
        gezeigt.current = stand
        setSicht(stand)
        setFlug(null)
        // Neue Runde nach einer Revanche: Der letzte Schuss gehört zur alten.
        if (!stand.ichBereit) setEreignis(null)
        if (passiert) {
          setEreignis(passiert)
          spieleGeraeusch(passiert.ausgang)
        }
        zeigeNaechsten()
      }
      if (!passiert || !zeigtFlug()) return lande()
      setFlug(passiert)
      spieleGeraeusch('schuss')
      landung.current = setTimeout(lande, FLUGZEIT)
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
    const beende = partie.beobachte(uebernimm, setLadefehler)
    return () => {
      beende()
      clearTimeout(landung.current)
      landung.current = undefined
      wartend.current = []
      letzte.current = gezeigt.current
    }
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

  return { sicht, ereignis, flug, ladefehler, aktionsfehler, beschaeftigt, lade, fuehreAus }
}
