import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/Button'
import {
  brauchtEinwilligung,
  starteUeberwachung,
  stoppeUeberwachung,
} from '@/services/ueberwachung'

// Neue Dienste oder Zwecke: Version erhöhen, dann wird neu gefragt.
const SPEICHER = 'einwilligung-v1'

/** Nicht notwendige Dienste laufen erst nach «ja». Ablehnen ist gleich einfach wie Erlauben. */
export function Einwilligung({ noetig = brauchtEinwilligung }: { noetig?: boolean }) {
  const { t } = useTranslation()
  const [antwort, setAntwort] = useState(() => localStorage.getItem(SPEICHER))

  useEffect(() => {
    if (noetig && antwort === 'ja') starteUeberwachung()
  }, [noetig, antwort])

  function entscheide(neu: 'ja' | 'nein') {
    localStorage.setItem(SPEICHER, neu)
    setAntwort(neu)
  }

  if (!noetig) return null
  if (antwort)
    return (
      <button
        type="button"
        className="underline"
        onClick={() => {
          stoppeUeberwachung()
          localStorage.removeItem(SPEICHER)
          setAntwort(null)
        }}
      >
        {t('einwilligung.aendern')}
      </button>
    )

  return (
    <section
      aria-labelledby="einwilligung-titel"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-rand bg-flaeche p-4 text-text"
    >
      <div className="mx-auto max-w-2xl space-y-3">
        <h2 id="einwilligung-titel" className="font-semibold">
          {t('einwilligung.titel')}
        </h2>
        <p>{t('einwilligung.text')}</p>
        <div className="flex gap-3">
          <Button art="sekundaer" className="flex-1" onClick={() => entscheide('nein')}>
            {t('einwilligung.nein')}
          </Button>
          <Button art="sekundaer" className="flex-1" onClick={() => entscheide('ja')}>
            {t('einwilligung.ja')}
          </Button>
        </div>
      </div>
    </section>
  )
}
