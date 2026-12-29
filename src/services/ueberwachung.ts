import { env } from '@/config/env'

/** Nur wenn hier etwas eingerichtet ist, braucht es überhaupt eine Einwilligung. */
export const brauchtEinwilligung = !!env.VITE_SENTRY_DSN

let sentry: Promise<typeof import('@sentry/react')> | null = null

/** Wird erst nach Einwilligung aufgerufen. Vorher wird Sentry nicht einmal geladen. */
export function starteUeberwachung() {
  if (!env.VITE_SENTRY_DSN || sentry) return
  sentry = import('@sentry/react').then((modul) => {
    modul.init({ dsn: env.VITE_SENTRY_DSN, environment: env.VITE_APP_ENV })
    return modul
  })
}

export function stoppeUeberwachung() {
  void sentry?.then((modul) => modul.close())
  sentry = null
}

export function meldeFehler(fehler: unknown) {
  console.error(fehler)
  void sentry?.then((modul) => modul.captureException(fehler))
}
