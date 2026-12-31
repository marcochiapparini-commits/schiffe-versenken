import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/Button'
import { Fehler, Laden } from '@/components/Zustaende'
import { Aufstellung } from './Aufstellung'
import { Gefecht } from './Gefecht'
import { spieleGeraeusch, useTon } from './geraeusche'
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
  const { sicht, ereignis, flug, ladefehler, aktionsfehler, beschaeftigt, lade, fuehreAus } =
    usePartie(partie)

  const weg = ladefehler instanceof PartieFehler
  const zuEnde = weg || sicht?.phase === 'fertig' || sicht?.gegnerWeg
  const imGefecht = !weg && sicht?.ichBereit && ['spielen', 'fertig'].includes(sicht.phase)

  const tonKnopf = (
    <Button
      art="sekundaer"
      onClick={() => {
        ton.schalte()
        // Hörprobe: So merkt man gleich, ob das Handy stumm ist.
        if (!ton.an) spieleGeraeusch('treffer')
      }}
    >
      <span aria-hidden>{ton.an ? '🔊' : '🔇'}&nbsp;</span>
      {t(ton.an ? 'spiel.tonAn' : 'spiel.tonAus')}
    </Button>
  )
  const revanche = sicht?.phase === 'fertig' && !sicht.gegnerWeg && sicht.revanche
  const revancheKnopf = revanche && !revanche.ich && partie.revanche && (
    <Button
      disabled={beschaeftigt}
      onClick={() => partie.revanche && void fuehreAus(partie.revanche())}
    >
      {t(revanche.gegner ? 'revanche.annehmen' : 'revanche.fragen')}
    </Button>
  )
  const verlassenKnopf = (
    <Button
      art={zuEnde && !revanche ? 'primaer' : 'sekundaer'}
      onClick={() => {
        if (zuEnde || window.confirm(t('spiel.verlassenFrage'))) verlasse()
      }}
    >
      {t(zuEnde ? 'spiel.neu' : 'spiel.verlassen')}
    </Button>
  )

  let inhalt: ReactNode
  if (weg) inhalt = <p role="alert">{t('online.fehler.nicht_gefunden')}</p>
  else if (!sicht) inhalt = ladefehler ? <Fehler nochmals={lade} /> : <Laden />
  else if (sicht.gegnerWeg && !imGefecht)
    inhalt = (
      <p role="status" className="text-lg">
        {t('spiel.gegnerWeg')}
      </p>
    )
  else if (!sicht.ichBereit)
    inhalt = (
      <Aufstellung
        beschaeftigt={beschaeftigt}
        bereit={(schiffe) => void fuehreAus(partie.aufstellen(schiffe))}
      />
    )
  else if (imGefecht)
    inhalt = (
      <Gefecht
        sicht={sicht}
        ereignis={ereignis}
        flug={flug}
        beschaeftigt={beschaeftigt || flug !== null}
        schiesse={(feld) => void fuehreAus(partie.schiessen(feld))}
        knoepfe={
          <div className="flex flex-col gap-1">
            {revancheKnopf}
            {tonKnopf}
            {verlassenKnopf}
          </div>
        }
      />
    )
  else
    inhalt = (
      <>
        <p role="status" className="text-lg">
          {t(sicht.phase === 'warten' ? 'spiel.warteAufBeitritt' : 'spiel.warteAufAufstellung')}
        </p>
        <Spielfeld beschriftung={t('spiel.eigenesFeld')} schiffe={sicht.eigeneSchiffe} />
      </>
    )

  return (
    <div className={`mx-auto max-w-lg ${imGefecht ? '-my-4 space-y-2' : 'space-y-4'}`}>
      <div className={imGefecht ? 'sr-only' : 'flex items-center justify-between gap-3'}>
        <h1 className="text-2xl font-bold">{titel}</h1>
        {!imGefecht && tonKnopf}
      </div>
      {sicht && !ladefehler && kopf?.(sicht)}
      {aktionsfehler && (
        <p role="alert" className="text-fehler">
          {t('spiel.zugFehler')}
        </p>
      )}
      {inhalt}
      {!imGefecht && verlassenKnopf}
    </div>
  )
}
