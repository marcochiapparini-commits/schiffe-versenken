import { hatBackend } from './env'

/** Feature Flags: unfertige oder optionale Funktionen hier ein- und ausschalten. */
export const features = {
  /** Zu zweit auf zwei Handys spielen. */
  online: hatBackend,
} as const
