import type { CSSProperties } from 'react'
import danebenBild from './medien/daneben.webp'
import trefferBild from './medien/treffer.webp'
import { GROESSE } from './regeln'

/** So lange fliegt eine Kugel. Erst danach zeigt das Spiel, was sie getroffen hat. */
export const FLUGZEIT = 800

const mitte = (feld: number) => ({
  x: ((feld % GROESSE) + 0.5) * 10,
  y: (Math.floor(feld / GROESSE) + 0.5) * 10,
})
const ort = (x: number, y: number) => ({ left: `${x}%`, top: `${y}%` })

interface Props {
  feld: number
  /** Die eigene Kanone steht vorn beim Spieler, die gegnerische hinten am Horizont. */
  vonVorn: boolean
}

/** Mündungsfeuer, Kugel im Bogen und ihr Schatten auf dem Wasser. */
export function Flug({ feld, vonVorn }: Props) {
  const ziel = mitte(feld)
  const start = { x: 50, y: vonVorn ? 108 : -25 }
  const strecke = {
    ...ort(ziel.x, ziel.y),
    '--weg-x': `${start.x - ziel.x}cqw`,
    '--weg-y': `${start.y - ziel.y}cqw`,
    animationDuration: `${FLUGZEIT}ms`,
  } as CSSProperties
  const dauer = { animationDuration: `${FLUGZEIT}ms` }
  return (
    <>
      <img
        src={trefferBild}
        alt=""
        className="aufrecht pointer-events-none absolute -mt-[9cqw] -ml-[9cqw] size-[18cqw] animate-muendung opacity-0"
        style={ort(start.x, start.y)}
      />
      <div className="raum pointer-events-none absolute size-0 animate-strecke" style={strecke}>
        <div className="absolute -mt-[2cqw] -ml-[2cqw] size-[4cqw] rounded-full bg-schatten blur-[2px]" />
        <div className="raum animate-bogen" style={dauer}>
          <div className="aufrecht absolute -mt-[3cqw] -ml-[3cqw] size-[6cqw] rounded-full bg-(image:--kugel)" />
        </div>
      </div>
    </>
  )
}

/** Was beim Einschlag kurz in die Höhe steigt: Wassersäule oder Feuerball. */
export function Einschlag({ feld, getroffen }: { feld: number; getroffen: boolean }) {
  const { x, y } = mitte(feld)
  return (
    <img
      src={getroffen ? trefferBild : danebenBild}
      alt=""
      style={ort(x, y)}
      className={`aufrecht pointer-events-none absolute opacity-0 ${
        getroffen
          ? '-mt-[20cqw] -ml-[12cqw] size-[24cqw] animate-feuerball'
          : '-mt-[22cqw] -ml-[5cqw] h-[26cqw] w-[10cqw] animate-fontaene'
      }`}
    />
  )
}
