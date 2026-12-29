import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/Button'
import { Fehler, Laden } from '@/components/Zustaende'
import { Aufstellung } from './Aufstellung'
import { Gefecht } from './Gefecht'
import { useTon } from './geraeusche'
import { PartieFehler, type Partie } from './partie'
import type { Sicht } from './regeln'
import { Spielfeld } from './Spielfeld'
import { usePartie } from './usePartie'

interface Props {
  partie: Partie
  titel: string
  verlasse: () => void
  /** Zusätzliches oberhalb des Feldes, zum Beispiel der Einladungscode. */
  kopf?: (sicht: Sicht) => ReactNode
}

/** Eine Partie von der Aufstellung bis zum Schluss, gegen Mensch oder Computer. */
export function Spieltisch({ partie, titel, verlasse, kopf }: Props) {
  const { t } = useTranslation()
  const ton = useTon()
  const { sicht, ereignis, ladefehler, aktionsfehler, beschaeftigt, lade, fuehreAus } =
    usePartie(partie)

  let inhalt: ReactNode
  if (ladefehler instanceof PartieFehler)
    inhalt = <p role="alert">{t('online.fehler.nicht_gefunden')}</p>
  else if (!sicht) inhalt = ladefehler ? <Fehler nochmals={lade} /> : <Laden />
  else if (!sicht.ichBereit)
    inhalt = (
      <Aufstellung
        beschaeftigt={beschaeftigt}
        bereit={(schiffe) => void fuehreAus(partie.aufstellen(schiffe))}
      />
    )
  else if (sicht.phase === 'warten' || sicht.phase === 'aufstellen')
    inhalt = (
      <>
        <p role="status" className="text-lg">
          {t(sicht.phase === 'warten' ? 'spiel.warteAufBeitritt' : 'spiel.warteAufAufstellung')}
        </p>
        <Spielfeld beschriftung={t('spiel.eigenesFeld')} schiffe={sicht.eigeneSchiffe} />
      </>
    )
  else
    inhalt = (
      <Gefecht
        sicht={sicht}
        ereignis={ereignis}
        beschaeftigt={beschaeftigt}
        schiesse={(feld) => void fuehreAus(partie.schiessen(feld))}
      />
    )

  const zuEnde = ladefehler instanceof PartieFehler || sicht?.phase === 'fertig'
  return (
    <div className="mx-auto max-w-lg space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{titel}</h1>
        <Button art="sekundaer" onClick={ton.schalte}>
          {t(ton.an ? 'spiel.tonAn' : 'spiel.tonAus')}
        </Button>
      </div>
      {sicht && !ladefehler && kopf?.(sicht)}
      {inhalt}
      {aktionsfehler && (
        <p role="alert" className="text-fehler">
          {t('spiel.zugFehler')}
        </p>
      )}
      <Button
        art={zuEnde ? 'primaer' : 'sekundaer'}
        onClick={() => {
          if (zuEnde || window.confirm(t('spiel.verlassenFrage'))) verlasse()
        }}
      >
        {t(zuEnde ? 'spiel.neu' : 'spiel.verlassen')}
      </Button>
    </div>
  )
}
