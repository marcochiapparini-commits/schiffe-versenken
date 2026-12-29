import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from './Button'

/** Jede Ansicht mit Daten behandelt: laden, leer, Fehler, offline, keine Berechtigung. */
export function Laden() {
  const { t } = useTranslation()
  return (
    <p role="status" className="py-8 text-center text-gedaempft">
      {t('zustand.laden')}
    </p>
  )
}

export function Leer({ children }: { children: ReactNode }) {
  return <p className="py-8 text-center text-gedaempft">{children}</p>
}

export function Fehler({ nochmals }: { nochmals?: () => void }) {
  const { t } = useTranslation()
  return (
    <div role="alert" className="space-y-3 py-8 text-center">
      <p className="text-fehler">{t('zustand.fehler')}</p>
      {nochmals && (
        <Button art="sekundaer" onClick={nochmals}>
          {t('zustand.nochmals')}
        </Button>
      )}
    </div>
  )
}
