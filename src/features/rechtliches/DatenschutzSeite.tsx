import { useTranslation } from 'react-i18next'

const abschnitte = ['partie', 'geraet', 'dienste', 'entwurf'] as const

export function DatenschutzSeite() {
  const { t } = useTranslation()
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t('datenschutz.titel')}</h1>
      {abschnitte.map((name) => (
        <p key={name}>{t(`datenschutz.${name}`)}</p>
      ))}
    </div>
  )
}
