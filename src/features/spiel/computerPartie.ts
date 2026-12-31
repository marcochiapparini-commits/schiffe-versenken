import { naechsterSchuss } from './computer'
import { PartieFehler, type Partie } from './partie'
import {
  flotteVollstaendig,
  trefferVon,
  versenkteVon,
  zufallsflotte,
  type Schiff,
  type Sicht,
} from './regeln'

const SCHLUESSEL = 'partie-computer'
/** Länger als der Flug einer Kugel, damit man jeden Einschlag in Ruhe sieht. */
export const DENKPAUSE = 1700

interface Stand {
  version: number
  ich: Schiff[]
  computer: Schiff[]
  meine: number[]
  seine: number[]
  ichAmZug: boolean
}

const neuerStand = (): Stand => ({
  version: 1,
  ich: [],
  computer: zufallsflotte(),
  meine: [],
  seine: [],
  ichAmZug: true,
})

function lies(): Stand {
  try {
    const gespeichert = localStorage.getItem(SCHLUESSEL)
    if (gespeichert) return JSON.parse(gespeichert) as Stand
  } catch {
    // Unlesbarer Spielstand: neu beginnen.
  }
  return neuerStand()
}

export const hatComputerPartie = () => localStorage.getItem(SCHLUESSEL) !== null
export const vergissComputerPartie = () => localStorage.removeItem(SCHLUESSEL)

const besiegt = (schuesse: number[], schiffe: Schiff[]) =>
  schiffe.length > 0 && versenkteVon(schuesse, schiffe).length === schiffe.length

function sichtVon(stand: Stand): Sicht {
  const gewonnen = besiegt(stand.meine, stand.computer)
  const fertig = gewonnen || besiegt(stand.seine, stand.ich)
  const bereit = stand.ich.length > 0
  return {
    version: stand.version,
    phase: fertig ? 'fertig' : bereit ? 'spielen' : 'aufstellen',
    ichAmZug: bereit && !fertig && stand.ichAmZug,
    gewonnen: fertig ? gewonnen : null,
    ichBereit: bereit,
    gegnerBereit: true,
    eigeneSchiffe: stand.ich,
    gegnerSchuesse: stand.seine,
    meineSchuesse: stand.meine,
    meineTreffer: trefferVon(stand.meine, stand.computer),
    versenkt: versenkteVon(stand.meine, stand.computer),
    gegnerSchiffe: fertig ? stand.computer : null,
  }
}

/** Spielt ganz im Browser. Der Stand überlebt das Neuladen der Seite. */
export function computerPartie(): Partie {
  let stand = lies()
  let melde: ((sicht: Sicht) => void) | null = null
  let wecker: ReturnType<typeof setTimeout> | undefined

  function setze(aenderung: Partial<Stand>) {
    stand = { ...stand, ...aenderung, version: stand.version + 1 }
    localStorage.setItem(SCHLUESSEL, JSON.stringify(stand))
    planeZug()
    return sichtVon(stand)
  }

  function planeZug() {
    clearTimeout(wecker)
    if (!melde || sichtVon(stand).phase !== 'spielen' || stand.ichAmZug) return
    wecker = setTimeout(() => {
      const feld = naechsterSchuss(
        stand.seine,
        trefferVon(stand.seine, stand.ich),
        versenkteVon(stand.seine, stand.ich),
      )
      const daneben = trefferVon([feld], stand.ich).length === 0
      const sicht = setze({ seine: [...stand.seine, feld], ichAmZug: daneben })
      melde?.(sicht)
    }, DENKPAUSE)
  }

  return {
    async stand() {
      return sichtVon(stand)
    },
    async aufstellen(schiffe) {
      if (!flotteVollstaendig(schiffe)) throw new PartieFehler('ungueltig')
      return setze({ ich: schiffe, ichAmZug: Math.random() < 0.5 })
    },
    async schiessen(feld) {
      if (!sichtVon(stand).ichAmZug || stand.meine.includes(feld))
        throw new PartieFehler('nicht_erlaubt')
      const treffer = trefferVon([feld], stand.computer).length > 0
      return setze({ meine: [...stand.meine, feld], ichAmZug: treffer })
    },
    beobachte(neuerMelder) {
      melde = neuerMelder
      planeZug()
      return () => {
        melde = null
        clearTimeout(wecker)
      }
    },
  }
}
