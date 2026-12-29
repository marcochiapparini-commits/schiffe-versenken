import { useCallback, useEffect, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Fehler, Laden } from '@/components/Zustaende'
import { leseKiEinwilligung, setzeKiEinwilligung } from '@/services/ki'
import { meldeFehler } from '@/services/ueberwachung'

export function KiEinwilligung({ nutzerId }: { nutzerId: string }) {
  const { t } = useTranslation()
  const hinweisId = useId()
  const [erlaubt, setErlaubt] = useState<boolean | null>(null)
  const [fehler, setFehler] = useState(false)

  const uebernimm = useCallback((anfrage: Promise<boolean>) => {
    anfrage.then(
      (wert) => {
        setErlaubt(wert)
        setFehler(false)
      },
      (grund: unknown) => {
        meldeFehler(grund)
        setFehler(true)
      },
    )
  }, [])
  const lade = useCallback(() => uebernimm(leseKiEinwilligung()), [uebernimm])
  useEffect(lade, [lade])

  if (fehler) return <Fehler nochmals={lade} />
  if (erlaubt === null) return <Laden />
  return (
    <>
      <label className="flex min-h-11 items-center gap-3 font-medium">
        <input
          type="checkbox"
          className="size-5"
          checked={erlaubt}
          aria-describedby={hinweisId}
          onChange={(e) => {
            const neu = e.target.checked
            uebernimm(setzeKiEinwilligung(nutzerId, neu).then(() => neu))
          }}
        />
        {t('konto.ki')}
      </label>
      <p id={hinweisId} className="text-gedaempft">
        {t('konto.kiHinweis')}
      </p>
    </>
  )
}
