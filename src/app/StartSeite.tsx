import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { Button } from '@/components/Button'
import { buttonKlassen } from '@/components/buttonKlassen'
import { Feld } from '@/components/Feld'
import { Karte } from '@/components/Karte'
import { features } from '@/config/features'
import startBild from '@/features/spiel/medien/start.webp'
import { hatComputerPartie } from '@/features/spiel/computerPartie'
import { erstelleOnlinePartie, gespeicherterZugang } from '@/features/spiel/onlinePartie'
import { PartieFehler } from '@/features/spiel/partie'
import { meldeFehler } from '@/services/ueberwachung'

export function StartSeite() {
  const { t } = useTranslation()
  const navigiere = useNavigate()
  const [code, setCode] = useState('')
  const [beschaeftigt, setBeschaeftigt] = useState(false)
  const [fehler, setFehler] = useState<'ausgelastet' | 'unbekannt' | null>(null)
  const offene = features.online ? gespeicherterZugang() : null

  async function erstelle() {
    if (offene && !window.confirm(t('start.ersetzenFrage'))) return
    setBeschaeftigt(true)
    setFehler(null)
    try {
      const zugang = await erstelleOnlinePartie()
      await navigiere(`/spiel/${zugang.code}`)
    } catch (grund) {
      const voll = grund instanceof PartieFehler && grund.art === 'ausgelastet'
      if (!voll) meldeFehler(grund)
      setFehler(voll ? 'ausgelastet' : 'unbekannt')
      setBeschaeftigt(false)
    }
  }

  function gibCodeEin(ereignis: FormEvent) {
    ereignis.preventDefault()
    const sauber = code.trim().toUpperCase()
    if (sauber) void navigiere(`/spiel/${encodeURIComponent(sauber)}`)
  }

  return (
    <div className="space-y-6">
      <img
        src={startBild}
        alt=""
        width={1280}
        height={720}
        className="h-auto w-full rounded-karte"
      />
      <h1 className="text-3xl font-bold">{t('start.titel')}</h1>
      <p className="text-lg text-gedaempft">{t('start.text')}</p>

      <Karte>
        <h2 className="mb-3 text-xl font-semibold">{t('start.zuZweit')}</h2>
        {features.online ? (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-3">
              {offene && (
                <Link to={`/spiel/${offene.code}`} className={buttonKlassen()}>
                  {t('start.weiter')}
                </Link>
              )}
              <Button
                art={offene ? 'sekundaer' : 'primaer'}
                disabled={beschaeftigt}
                onClick={() => void erstelle()}
              >
                {t('start.erstellen')}
              </Button>
            </div>
            {fehler && (
              <p role="alert" className="text-fehler">
                {t(`online.fehler.${fehler}`)}
              </p>
            )}
            <form onSubmit={gibCodeEin} className="flex items-end gap-3">
              <div className="flex-1">
                <Feld
                  beschriftung={t('start.code')}
                  value={code}
                  aendere={setCode}
                  maxLength={6}
                  autoCapitalize="characters"
                  autoComplete="off"
                  spellCheck={false}
                  required
                />
              </div>
              <Button type="submit" art="sekundaer">
                {t('start.mitCode')}
              </Button>
            </form>
          </div>
        ) : (
          <p>{t('online.ohneBackend')}</p>
        )}
      </Karte>

      <Karte>
        <h2 className="mb-3 text-xl font-semibold">{t('computer.titel')}</h2>
        <Link to="/computer" className={buttonKlassen('sekundaer')}>
          {t(hatComputerPartie() ? 'start.weiter' : 'start.computer')}
        </Link>
      </Karte>
    </div>
  )
}
