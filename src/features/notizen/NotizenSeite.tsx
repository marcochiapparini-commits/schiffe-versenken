import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { buttonKlassen } from '@/components/buttonKlassen'
import { Laden, Leer } from '@/components/Zustaende'
import { features } from '@/config/features'
import { useNutzer } from '@/features/konto/nutzerKontext'
import { Notizen } from './Notizen'
import { lokalerSpeicher, supabaseSpeicher } from './speicher'

export function NotizenSeite() {
  const { t } = useTranslation()
  const { nutzer, laedt } = useNutzer()

  let inhalt
  if (!features.konto) inhalt = <Notizen speicher={lokalerSpeicher} />
  else if (laedt) inhalt = <Laden />
  else if (nutzer)
    inhalt = (
      // key: Beim Wechsel des Kontos beginnt die Ansicht leer.
      <Notizen
        key={nutzer.id}
        speicher={supabaseSpeicher}
        kiVorschlag={features.kiTitelvorschlag}
      />
    )
  else
    inhalt = (
      <Leer>
        <span className="mb-4 block">{t('notizen.anmelden')}</span>
        <Link to="/konto" className={buttonKlassen()}>
          {t('notizen.zurAnmeldung')}
        </Link>
      </Leer>
    )

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">{t('notizen.titel')}</h1>
      {inhalt}
    </>
  )
}
