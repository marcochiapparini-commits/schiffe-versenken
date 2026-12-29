import { backend, supabase } from './supabase'

export interface Nutzer {
  id: string
  email: string | undefined
}

export function beobachteNutzer(melde: (nutzer: Nutzer | null) => void) {
  if (!supabase) {
    melde(null)
    return () => {}
  }
  const { data } = supabase.auth.onAuthStateChange((_ereignis, session) => {
    melde(session ? { id: session.user.id, email: session.user.email } : null)
  })
  return () => data.subscription.unsubscribe()
}

export async function sendeAnmeldelink(email: string) {
  const { error } = await backend().auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${window.location.origin}/konto` },
  })
  if (error) throw error
}

export async function abmelden() {
  const { error } = await backend().auth.signOut()
  if (error) throw error
}

export async function loescheKonto() {
  const { error } = await backend().functions.invoke('konto-loeschen', { method: 'POST' })
  if (error) throw error
  await backend().auth.signOut({ scope: 'local' })
}
