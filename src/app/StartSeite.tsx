import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { buttonKlassen } from '@/components/buttonKlassen'

export function StartSeite() {
  const { t } = useTranslation()
  return (
    <div className="space-y-4 py-8">
      <h1 className="text-3xl font-bold">{t('start.titel')}</h1>
      <p className="text-lg text-gedaempft">{t('start.text')}</p>
      <Link to="/notizen" className={buttonKlassen()}>
        {t('start.los')}
      </Link>
    </div>
  )
}
