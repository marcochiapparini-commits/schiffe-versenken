import { z } from 'zod'

// Die Content Security Policy verbietet eval; zod soll es darum gar nicht erst versuchen.
z.config({ jitless: true })

const optional = z
  .string()
  .optional()
  .transform((wert) => wert || undefined)

const schema = z
  .object({
    VITE_APP_ENV: z.enum(['development', 'staging', 'production']).default('development'),
    VITE_SUPABASE_URL: optional.pipe(z.url().optional()),
    VITE_SUPABASE_PUBLISHABLE_KEY: optional.refine(
      (key) => !key?.startsWith('sb_secret_'),
      'Das ist ein geheimer Schlüssel. Im Browser nur den Publishable Key verwenden.',
    ),
    VITE_SENTRY_DSN: optional.pipe(z.url().optional()),
  })
  .refine((e) => !e.VITE_SUPABASE_URL === !e.VITE_SUPABASE_PUBLISHABLE_KEY, {
    message: 'VITE_SUPABASE_URL und VITE_SUPABASE_PUBLISHABLE_KEY nur zusammen setzen.',
  })

export function leseEnv(quelle: Record<string, unknown>) {
  const ergebnis = schema.safeParse(quelle)
  if (!ergebnis.success) {
    throw new Error(`Ungültige Umgebungsvariablen:\n${z.prettifyError(ergebnis.error)}`)
  }
  return ergebnis.data
}

export const env = leseEnv(import.meta.env)
export const hatBackend = !!env.VITE_SUPABASE_URL
