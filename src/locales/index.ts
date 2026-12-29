import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import de from './de.json'
import en from './en.json'

export const sprachen = { de: 'Deutsch', en: 'English' } as const
export type Sprache = keyof typeof sprachen

const SPEICHER = 'sprache'
const istSprache = (wert: string | null | undefined): wert is Sprache => !!wert && wert in sprachen

function startsprache(): Sprache {
  const gespeichert = localStorage.getItem(SPEICHER)
  if (istSprache(gespeichert)) return gespeichert
  return navigator.languages.map((l) => l.slice(0, 2)).find(istSprache) ?? 'de'
}

i18n.on('languageChanged', (sprache) => {
  document.documentElement.lang = sprache
})

void i18n.use(initReactI18next).init({
  resources: { de: { translation: de }, en: { translation: en } },
  lng: startsprache(),
  fallbackLng: 'de',
  interpolation: { escapeValue: false },
})

export function wechsleSprache(sprache: Sprache) {
  localStorage.setItem(SPEICHER, sprache)
  void i18n.changeLanguage(sprache)
}

export default i18n
