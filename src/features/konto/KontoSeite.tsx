import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/Button'
import { Feld } from '@/components/Feld'
import { Karte } from '@/components/Karte'
import { Laden } from '@/components/Zustaende'
import { features } from '@/config/features'
import { sprachen, wechsleSprache, type Sprache } from '@/locales'
import { abmelden, loescheKonto, sendeAnmeldelink } from '@/services/auth'
import { meldeFehler } from '@/services/ueberwachung'
import { KiEinwilligung } from './KiEinwilligung'
import { useNutzer } from './nutzerKontext'

export function KontoSeite() {
  const { t, i18n } = useTranslation()
  const { nutzer, laedt } = useNutzer()
  const [email, setEmail] = useState('')
  const [gesendet, setGesendet] = useState(false)
  const [fehler, setFehler] = useState(false)
  const [beschaeftigt, setBeschaeftigt] = useState(false)

  async function fuehreAus(aktion: () => Promise<void>) {
    setBeschaeftigt(true)
    setFehler(false)
    try {
      await aktion()
    } catch (grund) {
      meldeFehler(grund)
      setFehler(true)
    } finally {
      setBeschaeftigt(false)
    }
  }

  function anmelden(ereignis: FormEvent) {
    ereignis.preventDefault()
    void fuehreAus(async () => {
      await sendeAnmeldelink(email)
      setGesendet(true)
    })
  }

  let inhalt
  if (!features.konto) inhalt = <p>{t('konto.ohneBackend')}</p>
  else if (laedt) inhalt = <Laden />
  else if (nutzer)
    inhalt = (
      <div className="space-y-4">
        <p>{t('konto.angemeldetAls', { email: nutzer.email ?? '' })}</p>
        <div className="flex flex-wrap gap-3">
          <Button art="sekundaer" disabled={beschaeftigt} onClick={() => void fuehreAus(abmelden)}>
            {t('konto.abmelden')}
          </Button>
          <Button
            art="gefahr"
            disabled={beschaeftigt}
            onClick={() => {
              if (window.confirm(t('konto.loeschenFrage'))) void fuehreAus(loescheKonto)
            }}
          >
            {t('konto.loeschen')}
          </Button>
        </div>
      </div>
    )
  else if (gesendet) inhalt = <p role="status">{t('konto.linkGesendet')}</p>
  else
    inhalt = (
      <form onSubmit={anmelden} className="space-y-4">
        <Feld
          beschriftung={t('konto.email')}
          type="email"
          autoComplete="email"
          value={email}
          aendere={setEmail}
          required
        />
        <Button type="submit" disabled={beschaeftigt}>
          {t('konto.linkSenden')}
        </Button>
      </form>
    )

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t('konto.titel')}</h1>
      <Karte>
        {inhalt}
        {fehler && (
          <p role="alert" className="mt-4 text-fehler">
            {t('zustand.fehler')}
          </p>
        )}
      </Karte>
      {features.kiTitelvorschlag && nutzer && (
        <Karte>
          <KiEinwilligung nutzerId={nutzer.id} />
        </Karte>
      )}
      <Karte>
        <label className="font-medium">
          {t('konto.sprache')}
          <select
            className="mt-1 block min-h-11 rounded-lg border border-rand bg-flaeche px-3"
            value={i18n.language}
            onChange={(e) => wechsleSprache(e.target.value as Sprache)}
          >
            {Object.entries(sprachen).map(([kuerzel, name]) => (
              <option key={kuerzel} value={kuerzel}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </Karte>
    </div>
  )
}
