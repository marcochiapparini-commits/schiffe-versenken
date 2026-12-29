import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

export function NichtGefunden() {
  const { t } = useTranslation()
  return (
    <div className="space-y-4 py-8 text-center">
      <h1 className="text-2xl font-bold">{t('zustand.nichtGefunden')}</h1>
      <Link to="/" className="underline">
        {t('zustand.zurStartseite')}
      </Link>
    </div>
  )
}
