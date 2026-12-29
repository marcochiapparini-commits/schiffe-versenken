import type de from './de.json'

// Macht falsche oder fehlende Textschlüssel zu Typfehlern.
declare module 'i18next' {
  interface CustomTypeOptions {
    resources: { translation: typeof de }
  }
}
