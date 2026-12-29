import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { computerPartie, vergissComputerPartie } from './computerPartie'
import { Spieltisch } from './Spieltisch'

export function ComputerSeite() {
  const { t } = useTranslation()
  const [spiel, setSpiel] = useState(() => ({ nr: 0, partie: computerPartie() }))
  return (
    <Spieltisch
      key={spiel.nr}
      partie={spiel.partie}
      titel={t('computer.titel')}
      verlasse={() => {
        vergissComputerPartie()
        setSpiel({ nr: spiel.nr + 1, partie: computerPartie() })
      }}
    />
  )
}
