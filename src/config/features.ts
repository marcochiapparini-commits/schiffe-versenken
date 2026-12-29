import { hatBackend } from './env'

/** Feature Flags: unfertige oder optionale Funktionen hier ein- und ausschalten. */
export const features = {
  konto: hatBackend,
  kiTitelvorschlag: hatBackend,
} as const
