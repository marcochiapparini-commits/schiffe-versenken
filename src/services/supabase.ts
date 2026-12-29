import { createClient } from '@supabase/supabase-js'
import { env } from '@/config/env'
import type { Database } from './database.types'

export const supabase =
  env.VITE_SUPABASE_URL && env.VITE_SUPABASE_PUBLISHABLE_KEY
    ? createClient<Database>(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY)
    : null

export function backend() {
  if (!supabase) throw new Error('Kein Backend eingerichtet (siehe .env.example).')
  return supabase
}
