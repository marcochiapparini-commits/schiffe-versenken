import { useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Einschlag, Flug } from './Flug'
import danebenBild from './medien/daneben.webp'
import meerBild from './medien/meer.webp'
import trefferBild from './medien/treffer.webp'
import { FELDER, felderVon, FLOTTE, GROESSE, koordinate, type Schiff } from './regeln'
import { Schiffsbild } from './Schiffsbild'

const alleFelder = Array.from({ length: FELDER }, (_, feld) => feld)
const reihe = Array.from({ length: GROESSE }, (_, i) => i)
/** Jedes Schiff besteht aus gestapelten Schichten desselben Bildes. So bekommt es Höhe. */
const SCHICHTEN = [0.7, 1.4, 2.1, 2.8, 3.5, 4.2]
const hoehe = (cqw: number): CSSProperties => ({ transform: `translateZ(${cqw}cqw)` })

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
  /** Hierhin ist gerade eine Kugel unterwegs. */
  flug?: number | undefined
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
  flug,
}: Props) {
  const { t } = useTranslation()
  const [fokus, setFokus] = useState(0)
  const raster = useRef<HTMLDivElement>(null)
  const belegt = new Map(schiffe.flatMap((s) => felderVon(s).map((feld) => [feld, s] as const)))
  const letzter = schuesse.at(-1)
  const dunkel = aktiv === false ? 'brightness-60' : ''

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

  const schiffsbild = (schiff: Schiff, klassen: string, rahmen = '') => (
    <div
      key={schiff.nr}
      className={`absolute h-1/10 p-[0.6%] ${rahmen}`}
      style={{
        left: `${(schiff.start % GROESSE) * 10}%`,
        top: `${Math.floor(schiff.start / GROESSE) * 10}%`,
        width: `${FLOTTE[schiff.nr].laenge * 10}%`,
        // Um die Mitte des ersten Feldes drehen, damit es an seinem Platz bleibt.
        transformOrigin: `${50 / FLOTTE[schiff.nr].laenge}% 50%`,
        transform: schiff.senkrecht ? 'rotate(90deg)' : undefined,
      }}
    >
      <Schiffsbild nr={schiff.nr} className={`size-full ${klassen}`} />
    </div>
  )
  const gesunken = (schiff: Schiff) => versenkt.some((s) => s.nr === schiff.nr)
  const ebene = `pointer-events-none absolute inset-0 ${dunkel}`

  return (
    <div className="tisch text-xs text-gedaempft">
      <div className="buehne">
        <div className="platte raum grid grid-cols-[1rem_1fr] grid-rows-[1.25rem_1fr]">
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
            className="raum relative aspect-square select-none"
            {...(waehle ? {} : { role: 'img', 'aria-label': beschriftung })}
          >
            <div
              className={`${ebene} rounded-t-lg bg-meer bg-cover ${aktiv ? 'ring-4 ring-highlight' : ''}`}
              style={{ backgroundImage: `url(${meerBild})` }}
            />
            {/* Vordere Kante: Das Meer ist ein Block, keine Scheibe. */}
            <div className="pointer-events-none absolute inset-x-0 top-full h-[7cqw] origin-top -rotate-x-90 bg-meer" />
            <div className={ebene} style={hoehe(0.1)}>
              {schiffe.map((schiff) =>
                schiffsbild(
                  schiff,
                  'translate-y-[12%] opacity-60 blur-[1px] brightness-0',
                  hervorgehoben === schiff.nr ? 'rounded-full bg-highlight/70' : '',
                ),
              )}
            </div>
            <div
              ref={raster}
              className={`absolute inset-0 grid grid-cols-10 grid-rows-10 ${dunkel}`}
              style={hoehe(0.2)}
              {...(waehle
                ? { role: 'group', 'aria-label': beschriftung, onKeyDown: bewege }
                : { 'aria-hidden': true })}
            >
              {alleFelder.map((feld) => {
                const ist = zustand(feld)
                const klassen = `relative border-[0.5px] border-gitter ${feld === letzter ? 'z-10 ring-2 ring-highlight' : ''}`
                // Treffer auf sichtbaren Schiffen liegen weiter unten auf der Höhe des Decks.
                const bild =
                  ist === 'daneben'
                    ? danebenBild
                    : ist === 'treffer' && !belegt.has(feld) && trefferBild
                const inhalt = bild && (
                  <img
                    src={bild}
                    alt=""
                    draggable={false}
                    className={`absolute inset-0 size-full ${feld === letzter ? 'animate-einschlag' : ''}`}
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
            {SCHICHTEN.map((z, i) => (
              <div key={z} className={ebene} style={hoehe(z)}>
                {schiffe
                  // Versenkte liegen tiefer im Wasser.
                  .filter((schiff) => i < 2 || !gesunken(schiff))
                  .map((schiff) =>
                    schiffsbild(
                      schiff,
                      gesunken(schiff)
                        ? 'brightness-75 sepia'
                        : i < SCHICHTEN.length - 1
                          ? 'brightness-50'
                          : '',
                    ),
                  )}
              </div>
            ))}
            <div className={ebene} style={hoehe(4.4)}>
              {treffer
                .filter((feld) => belegt.has(feld))
                .map((feld) => (
                  <img
                    key={feld}
                    src={trefferBild}
                    alt=""
                    className={`absolute size-1/10 ${feld === letzter ? 'animate-einschlag' : ''} ${zustand(feld) === 'versenkt' ? 'scale-60' : ''}`}
                    style={{
                      left: `${(feld % GROESSE) * 10}%`,
                      top: `${Math.floor(feld / GROESSE) * 10}%`,
                    }}
                  />
                ))}
            </div>
            {letzter !== undefined && (
              <Einschlag
                key={schuesse.length}
                feld={letzter}
                getroffen={treffer.includes(letzter)}
              />
            )}
            {flug !== undefined && <Flug key={`flug-${flug}`} feld={flug} vonVorn={!!waehle} />}
          </div>
        </div>
      </div>
    </div>
  )
}
