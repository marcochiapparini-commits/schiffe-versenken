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
  schiesse: (feld: number) => void
  beschaeftigt: boolean
}

export function Gefecht({ sicht, ereignis, schiesse, beschaeftigt }: Props) {
  const { t } = useTranslation()
  const versenkteEigene = versenkteVon(sicht.gegnerSchuesse, sicht.eigeneSchiffe)
  const zug =
    sicht.phase === 'fertig'
      ? sicht.gewonnen
        ? 'gewonnen'
        : 'verloren'
      : sicht.ichAmZug
        ? 'ichAmZug'
        : 'gegnerAmZug'

  return (
    <div className="space-y-4">
      <div role="status" className="rounded-karte border border-rand bg-flaeche p-3 text-center">
        <p className="text-xl font-semibold">{t(`spiel.${zug}`)}</p>
        <p className="min-h-6 text-gedaempft">
          {ereignis &&
            t(`spiel.ereignis.${ereignis.wer}.${ereignis.ausgang}`, {
              ort: koordinate(ereignis.feld),
            })}
        </p>
      </div>

      <section aria-labelledby="gegner" className="space-y-2">
        <h2 id="gegner" className="font-semibold">
          {t('spiel.gegnerFeld')}
        </h2>
        <Spielfeld
          beschriftung={t('spiel.gegnerFeld')}
          schiffe={sicht.gegnerSchiffe ?? sicht.versenkt}
          schuesse={sicht.meineSchuesse}
          treffer={sicht.meineTreffer}
          versenkt={sicht.versenkt}
          gesperrt={!sicht.ichAmZug || beschaeftigt}
          waehle={(feld) => {
            if (!sicht.meineSchuesse.includes(feld)) schiesse(feld)
          }}
        />
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {schiffNummern.map((nr) => {
            const gesunken = sicht.versenkt.some((s) => s.nr === nr)
            return (
              <li key={nr} className="flex items-center gap-1">
                <Schiffsbild nr={nr} className="h-3 w-auto" />
                <span className={gesunken ? 'text-gedaempft line-through' : ''}>
                  {t(`schiff.${FLOTTE[nr].art}`)}
                </span>
                {gesunken && <span className="sr-only">{t('spiel.zustand.versenkt')}</span>}
              </li>
            )
          })}
        </ul>
      </section>

      <section aria-labelledby="eigenes" className="w-3/5 min-w-52 space-y-2">
        <h2 id="eigenes" className="font-semibold">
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
        />
      </section>
    </div>
  )
}
