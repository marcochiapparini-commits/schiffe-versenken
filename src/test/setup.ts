import { beforeEach } from 'vitest'
import i18n from '@/locales'

beforeEach(async () => {
  localStorage.clear()
  await i18n.changeLanguage('de')
})
