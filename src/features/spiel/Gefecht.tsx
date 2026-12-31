import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  FLOTTE,
  koordinate,
  schiffNummern,
  trefferVon,
  versenkteVon,
  type Ereignis,
  type Sicht,
} from './regeln'
import { Schiffsbild } from './Schiffsbild'
import { Spielfeld } from './Spielfeld'

interface Props {
  sicht: Sicht
  ereignis: Ereignis | null
  /** Kugel, die gerade fliegt. Der Ausgang steht erst nach der Landung fest. */
  flug: Pick<Ereignis, 'wer' | 'feld'> | null
  schiesse: (feld: number) => void
  beschaeftigt: boolean
  /** Ton und Beenden: stehen neben dem eigenen Feld, damit alles auf einen Bildschirm passt. */
  knoepfe: ReactNode
}

const anzeige = {
  ichAmZug: { zeichen: '🎯', klassen: 'bg-highlight text-primaer' },
  gegnerAmZug: { zeichen: '⏳', klassen: 'border border-rand bg-flaeche text-text' },
  gewonnen: { zeichen: '🏆', klassen: 'bg-highlight text-primaer' },
  verloren: { zeichen: '🌊', klassen: 'border border-rand bg-flaeche text-text' },
  gegnerWeg: { zeichen: '👋', klassen: 'border border-rand bg-flaeche text-text' },
}

export function Gefecht({ sicht, ereignis, flug, schiesse, beschaeftigt, knoepfe }: Props) {
  const { t } = useTranslation()
  const versenkteEigene = versenkteVon(sicht.gegnerSchuesse, sicht.eigeneSchiffe)
  const fertig = sicht.phase === 'fertig'
  const laeuft = !fertig && !sicht.gegnerWeg
  const amZug = sicht.ichAmZug ? 'ichAmZug' : 'gegnerAmZug'
  const ergebnis = sicht.gewonnen ? 'gewonnen' : 'verloren'
  const zug = fertig ? ergebnis : sicht.gegnerWeg ? 'gegnerWeg' : amZug

  return (
    <div className="space-y-2">
      <div
        role="status"
        className={`sticky top-0 z-30 rounded-lg px-3 py-1.5 text-center ${anzeige[zug].klassen}`}
      >
        <p className="text-xl font-bold">
          <span aria-hidden>{anzeige[zug].zeichen} </span>
          {t(`spiel.${zug}`)}
        </p>
        <p className="min-h-5 text-sm">
          {ereignis &&
            t(`spiel.ereignis.${ereignis.wer}.${ereignis.ausgang}`, {
              ort: koordinate(ereignis.feld),
            })}
        </p>
      </div>

      {/* So gross wie möglich, aber nur so hoch, dass das eigene Feld darunter noch Platz hat. */}
      <section
        aria-labelledby="gegner"
        className="mx-auto w-[min(100%,calc((100dvh-22rem)/0.81))] min-w-64"
      >
        <h2 id="gegner" className="text-sm font-semibold">
          {t('spiel.gegnerFeld')}
        </h2>
        <Spielfeld
          beschriftung={t('spiel.gegnerFeld')}
          schiffe={sicht.gegnerSchiffe ?? sicht.versenkt}
          schuesse={sicht.meineSchuesse}
          treffer={sicht.meineTreffer}
          versenkt={sicht.versenkt}
          aktiv={laeuft ? sicht.ichAmZug : undefined}
          gesperrt={!laeuft || !sicht.ichAmZug || beschaeftigt}
          flug={flug?.wer === 'ich' ? flug.feld : undefined}
          waehle={(feld) => {
            if (!sicht.meineSchuesse.includes(feld)) schiesse(feld)
          }}
        />
      </section>

      <div className="flex gap-4">
        <section aria-labelledby="eigenes" className="w-44 shrink-0">
          <h2 id="eigenes" className="text-sm font-semibold">
            {t('spiel.eigenesFeld')}
          </h2>
          <Spielfeld
            beschriftung={t('spiel.eigenesFeldStand', {
              uebrig: FLOTTE.length - versenkteEigene.length,
            })}
            schiffe={sicht.eigeneSchiffe}
            schuesse={sicht.gegnerSchuesse}
            treffer={trefferVon(sicht.gegnerSchuesse, sicht.eigeneSchiffe)}
            versenkt={versenkteEigene}
            aktiv={laeuft ? !sicht.ichAmZug : undefined}
            flug={flug?.wer === 'gegner' ? flug.feld : undefined}
          />
        </section>
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-1">
          {!sicht.revanche || !fertig ? (
            <section aria-labelledby="ziele">
              <h2 id="ziele" className="text-sm font-semibold">
                {t('spiel.ziele')}
              </h2>
              <ul className="text-xs leading-tight">
                {schiffNummern.map((nr) => {
                  const gesunken = sicht.versenkt.some((s) => s.nr === nr)
                  return (
                    <li key={nr} className="flex items-center gap-1">
                      <Schiffsbild nr={nr} className="h-2.5 w-8 object-contain" />
                      <span className={gesunken ? 'text-gedaempft line-through' : ''}>
                        {t(`schiff.${FLOTTE[nr].art}`)}
                      </span>
                      {gesunken && <span className="sr-only">{t('spiel.zustand.versenkt')}</span>}
                    </li>
                  )
                })}
              </ul>
            </section>
          ) : (
            <p role="status" className="font-semibold">
              {sicht.gegnerWeg
                ? t('spiel.gegnerWeg')
                : sicht.revanche.ich
                  ? t('revanche.gefragt')
                  : sicht.revanche.gegner && t('revanche.eingeladen')}
            </p>
          )}
          {knoepfe}
        </div>
      </div>
    </div>
  )
}
