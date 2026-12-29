import { useSyncExternalStore } from 'react'
import danebenUrl from './medien/daneben.mp3'
import trefferUrl from './medien/treffer.mp3'
import versenktUrl from './medien/versenkt.mp3'
import type { Ausgang } from './regeln'

const urls: Record<Ausgang, string> = {
  daneben: danebenUrl,
  treffer: trefferUrl,
  versenkt: versenktUrl,
}
const SCHLUESSEL = 'ton'

let kontext: AudioContext | null = null
const klaenge = new Map<Ausgang, AudioBuffer>()

/** Browser erlauben Ton erst nach einer Berührung. Darum beim ersten Tippen vorbereiten. */
function bereiteVor() {
  if (!kontext) {
    kontext = new AudioContext()
    for (const [name, url] of Object.entries(urls) as [Ausgang, string][])
      fetch(url)
        .then((antwort) => antwort.arrayBuffer())
        .then((daten) => kontext?.decodeAudioData(daten))
        // Ohne Ton bleibt das Spiel voll spielbar, darum kein Fehler für die Spieler.
        .then((klang) => klang && klaenge.set(name, klang), console.warn)
  }
  // Nach einem Anruf oder im Hintergrund hält das Handy den Ton an.
  if (kontext.state !== 'running') void kontext.resume()
}

export function aktiviereTon() {
  window.addEventListener('pointerup', bereiteVor)
  window.addEventListener('keyup', bereiteVor)
  return () => {
    window.removeEventListener('pointerup', bereiteVor)
    window.removeEventListener('keyup', bereiteVor)
  }
}

const istAn = () => localStorage.getItem(SCHLUESSEL) !== 'aus'

export function spieleGeraeusch(name: Ausgang) {
  const klang = klaenge.get(name)
  if (!kontext || !klang || !istAn()) return
  const quelle = kontext.createBufferSource()
  quelle.buffer = klang
  quelle.connect(kontext.destination)
  quelle.start()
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
