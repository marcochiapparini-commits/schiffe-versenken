import { useSyncExternalStore } from 'react'
import danebenUrl from './medien/daneben.mp3'
import schussUrl from './medien/schuss.mp3'
import trefferUrl from './medien/treffer.mp3'
import versenktUrl from './medien/versenkt.mp3'
import type { Ausgang } from './regeln'

type Klang = Ausgang | 'schuss'
const urls: Record<Klang, string> = {
  schuss: schussUrl,
  daneben: danebenUrl,
  treffer: trefferUrl,
  versenkt: versenktUrl,
}
const SCHLUESSEL = 'ton'

let kontext: AudioContext | null = null
const klaenge = new Map<Klang, Promise<AudioBuffer>>()

/** Browser erlauben Ton erst nach einer Berührung. Darum beim ersten Tippen vorbereiten. */
function bereiteVor() {
  if (!kontext) {
    // iPhones unterdrücken Webton bei eingeschaltetem Stummschalter, ausser er gilt als Wiedergabe.
    const sitzung = (navigator as { audioSession?: { type: string } }).audioSession
    if (sitzung) sitzung.type = 'playback'
    const neu = new AudioContext()
    kontext = neu
    for (const [name, url] of Object.entries(urls) as [Klang, string][]) {
      const klang = fetch(url)
        .then((antwort) => antwort.arrayBuffer())
        .then((daten) => neu.decodeAudioData(daten))
      // Ohne Ton bleibt das Spiel voll spielbar, darum kein Fehler für die Spieler.
      klang.catch(console.warn)
      klaenge.set(name, klang)
    }
  }
  // Nach einem Anruf oder im Hintergrund hält das Handy den Ton an.
  if (kontext.state !== 'running') void kontext.resume()
}

// Safari zählt nicht jedes Ereignis als Berührung, darum mehrere.
const beruehrungen = ['pointerup', 'touchend', 'click', 'keydown'] as const
export function aktiviereTon() {
  for (const art of beruehrungen) window.addEventListener(art, bereiteVor, true)
  return () => {
    for (const art of beruehrungen) window.removeEventListener(art, bereiteVor, true)
  }
}

const istAn = () => localStorage.getItem(SCHLUESSEL) !== 'aus'

export function spieleGeraeusch(name: Klang) {
  const ziel = kontext
  if (!ziel || !istAn()) return
  void klaenge.get(name)?.then(
    (klang) => {
      const quelle = ziel.createBufferSource()
      quelle.buffer = klang
      quelle.connect(ziel.destination)
      quelle.start()
    },
    () => {},
  )
}

const zuhoerer = new Set<() => void>()
export function useTon() {
  const an = useSyncExternalStore((melde) => {
    zuhoerer.add(melde)
    return () => zuhoerer.delete(melde)
  }, istAn)
  return {
    an,
    schalte() {
      localStorage.setItem(SCHLUESSEL, an ? 'aus' : 'an')
      zuhoerer.forEach((melde) => melde())
    },
  }
}
