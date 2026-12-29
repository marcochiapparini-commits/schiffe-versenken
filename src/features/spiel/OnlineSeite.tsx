import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router'
import { Button } from '@/components/Button'
import { Karte } from '@/components/Karte'
import { features } from '@/config/features'
import { meldeFehler } from '@/services/ueberwachung'
import {
  gespeicherterZugang,
  onlinePartie,
  tritt,
  verlasseOnlinePartie,
  type Zugang,
} from './onlinePartie'
import { PartieFehler, type PartieFehlerArt } from './partie'
import { Spieltisch } from './Spieltisch'

export function OnlineSeite() {
  const code = (useParams().code ?? '').toUpperCase()
  return <OnlineSpiel key={code} code={code} />
}

function OnlineSpiel({ code }: { code: string }) {
  const { t } = useTranslation()
  const navigiere = useNavigate()
  const [zugang, setZugang] = useState(() => {
    const gespeichert = gespeicherterZugang()
    return gespeichert?.code === code ? gespeichert : null
  })
  const partie = useMemo(() => (zugang ? onlinePartie(zugang) : null), [zugang])

  if (!features.online)
    return (
      <>
        <h1 className="text-2xl font-bold">{t('online.titel')}</h1>
        <p>{t('online.ohneBackend')}</p>
      </>
    )
  if (!partie) return <Beitritt code={code} beigetreten={setZugang} />
  return (
    <Spieltisch
      partie={partie}
      titel={t('online.titel')}
      kopf={(sicht) => sicht.phase === 'warten' && <Einladung code={code} />}
      verlasse={() => {
        if (zugang) void verlasseOnlinePartie(zugang)
        void navigiere('/')
      }}
    />
  )
}

/** Erst auf Knopfdruck beitreten: Wer den Link nur anschaut, besetzt keinen Platz. */
function Beitritt({ code, beigetreten }: { code: string; beigetreten: (z: Zugang) => void }) {
  const { t } = useTranslation()
  // Bleibt bei einem zweiten Versuch gleich, falls die erste Antwort verloren ging.
  const [token] = useState(() => crypto.randomUUID())
  const [beschaeftigt, setBeschaeftigt] = useState(false)
  const [fehler, setFehler] = useState<PartieFehlerArt | 'unbekannt' | null>(null)

  async function beitreten() {
    setBeschaeftigt(true)
    setFehler(null)
    try {
      beigetreten(await tritt(code, token))
    } catch (grund) {
      if (grund instanceof PartieFehler) setFehler(grund.art)
      else {
        meldeFehler(grund)
        setFehler('unbekannt')
      }
      setBeschaeftigt(false)
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t('online.titel')}</h1>
      <p>{t('online.eingeladen', { code })}</p>
      <Button disabled={beschaeftigt} onClick={() => void beitreten()}>
        {t('online.beitreten')}
      </Button>
      {fehler && (
        <p role="alert" className="text-fehler">
          {t(`online.fehler.${fehler}`)}
        </p>
      )}
    </div>
  )
}

function Einladung({ code }: { code: string }) {
  const { t } = useTranslation()
  const [kopiert, setKopiert] = useState(false)
  const url = `${window.location.origin}/spiel/${code}`

  async function teile() {
    try {
      if ('share' in navigator) await navigator.share({ title: t('app.name'), url })
      else {
        await (navigator as Navigator).clipboard.writeText(url)
        setKopiert(true)
      }
    } catch {
      // Teilen abgebrochen: Der Code steht weiterhin da.
    }
  }

  return (
    <Karte>
      <div className="space-y-3 text-center">
        <p>{t('online.einladung')}</p>
        <p className="text-3xl font-bold tracking-widest">{code}</p>
        <Button onClick={() => void teile()}>{t('online.teilen')}</Button>
        <p role="status">{kopiert && t('online.kopiert')}</p>
      </div>
    </Karte>
  )
}
