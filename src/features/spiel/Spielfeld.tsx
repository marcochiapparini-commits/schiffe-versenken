import { useRef, useState, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import danebenBild from './medien/daneben.webp'
import meerBild from './medien/meer.webp'
import trefferBild from './medien/treffer.webp'
import { FELDER, felderVon, FLOTTE, GROESSE, koordinate, type Schiff } from './regeln'
import { Schiffsbild } from './Schiffsbild'

const alleFelder = Array.from({ length: FELDER }, (_, feld) => feld)
const reihe = Array.from({ length: GROESSE }, (_, i) => i)
const schritte: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -GROESSE,
  ArrowDown: GROESSE,
}

interface Props {
  beschriftung: string
  schiffe: Schiff[]
  schuesse?: number[]
  treffer?: number[]
  versenkt?: Schiff[]
  /** Ohne diese Funktion ist das Feld ein reines Bild. */
  waehle?: (feld: number) => void
  gesperrt?: boolean
  /** Rahmen um das Feld, auf dem gerade etwas passiert; das andere wird dunkler. */
  aktiv?: boolean | undefined
  hervorgehoben?: number | undefined
}

export function Spielfeld({
  beschriftung,
  schiffe,
  schuesse = [],
  treffer = [],
  versenkt = [],
  waehle,
  gesperrt = false,
  aktiv,
  hervorgehoben,
}: Props) {
  const { t } = useTranslation()
  const [fokus, setFokus] = useState(0)
  const raster = useRef<HTMLDivElement>(null)
  const belegt = new Map(schiffe.flatMap((s) => felderVon(s).map((feld) => [feld, s] as const)))
  const letzter = schuesse.at(-1)

  function zustand(feld: number) {
    const schiff = belegt.get(feld)
    if (treffer.includes(feld))
      return versenkt.some((s) => felderVon(s).includes(feld)) ? 'versenkt' : 'treffer'
    if (schuesse.includes(feld)) return 'daneben'
    return schiff ? 'schiff' : 'frei'
  }

  function bewege(ereignis: KeyboardEvent) {
    const schritt = schritte[ereignis.key]
    if (!schritt) return
    ereignis.preventDefault()
    const ziel = fokus + schritt
    const gleicheZeile = Math.floor(ziel / GROESSE) === Math.floor(fokus / GROESSE)
    if (ziel < 0 || ziel >= FELDER || (Math.abs(schritt) === 1 && !gleicheZeile)) return
    setFokus(ziel)
    raster.current?.querySelectorAll('button')[ziel]?.focus()
  }

  return (
    <div className="grid grid-cols-[1rem_1fr] grid-rows-[1.25rem_1fr] text-xs text-gedaempft">
      <span />
      <div aria-hidden className="grid grid-cols-10 text-center">
        {reihe.map((i) => (
          <span key={i}>{String.fromCharCode(65 + i)}</span>
        ))}
      </div>
      <div aria-hidden className="grid grid-rows-10 items-center leading-none">
        {reihe.map((i) => (
          <span key={i}>{i + 1}</span>
        ))}
      </div>
      <div
        className={`relative aspect-square overflow-hidden rounded-lg bg-meer bg-cover select-none ${aktiv === undefined ? '' : aktiv ? 'ring-4 ring-highlight' : 'brightness-60'}`}
        style={{ backgroundImage: `url(${meerBild})` }}
        {...(waehle ? {} : { role: 'img', 'aria-label': beschriftung })}
      >
        {schiffe.map((schiff) => {
          const { laenge } = FLOTTE[schiff.nr]
          const gesunken = versenkt.some((s) => s.nr === schiff.nr)
          return (
            <div
              key={schiff.nr}
              className={`absolute h-1/10 p-[0.6%] ${hervorgehoben === schiff.nr ? 'rounded-full bg-highlight/60' : ''}`}
              style={{
                left: `${(schiff.start % GROESSE) * 10}%`,
                top: `${Math.floor(schiff.start / GROESSE) * 10}%`,
                width: `${laenge * 10}%`,
                // Um die Mitte des ersten Feldes drehen, damit es an seinem Platz bleibt.
                transformOrigin: `${50 / laenge}% 50%`,
                transform: schiff.senkrecht ? 'rotate(90deg)' : undefined,
              }}
            >
              <Schiffsbild
                nr={schiff.nr}
                className={`size-full ${gesunken ? 'brightness-75 sepia' : ''}`}
              />
            </div>
          )
        })}
        <div
          ref={raster}
          className="absolute inset-0 grid grid-cols-10 grid-rows-10"
          {...(waehle
            ? { role: 'group', 'aria-label': beschriftung, onKeyDown: bewege }
            : { 'aria-hidden': true })}
        >
          {alleFelder.map((feld) => {
            const ist = zustand(feld)
            const klassen = `relative border-[0.5px] border-gitter ${feld === letzter ? 'z-10 ring-2 ring-highlight' : ''}`
            const bild =
              ist === 'daneben'
                ? danebenBild
                : ist === 'frei' || ist === 'schiff'
                  ? null
                  : trefferBild
            const inhalt = bild && (
              <img
                src={bild}
                alt=""
                draggable={false}
                className={`absolute inset-0 size-full ${feld === letzter ? 'animate-einschlag' : ''} ${ist === 'versenkt' ? 'scale-60' : ''}`}
              />
            )
            if (!waehle)
              return (
                <span key={feld} className={klassen}>
                  {inhalt}
                </span>
              )
            return (
              <button
                key={feld}
                type="button"
                tabIndex={feld === fokus ? 0 : -1}
                aria-disabled={gesperrt || undefined}
                aria-label={t('spiel.feld', {
                  ort: koordinate(feld),
                  zustand: t(`spiel.zustand.${ist}`),
                })}
                className={`${klassen} touch-manipulation focus-visible:z-20 focus-visible:-outline-offset-2 focus-visible:outline-highlight ${gesperrt ? '' : 'cursor-crosshair hover:bg-gitter'}`}
                onFocus={() => setFokus(feld)}
                onClick={() => {
                  if (!gesperrt) waehle(feld)
                }}
              >
                {inhalt}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
