import { useTranslation } from 'react-i18next'

export function DatenschutzSeite() {
  const { t } = useTranslation()
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">{t('datenschutz.titel')}</h1>
      <p>{t('datenschutz.platzhalter')}</p>
    </>
  )
}
