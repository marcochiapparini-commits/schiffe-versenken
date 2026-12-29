import { beforeEach } from 'vitest'
import i18n from '@/locales'
import '@/styles/index.css'

beforeEach(async () => {
  localStorage.clear()
  await i18n.changeLanguage('de')
})
