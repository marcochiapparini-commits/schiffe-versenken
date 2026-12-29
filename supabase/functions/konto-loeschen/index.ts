import { withSupabase } from '@supabase/server'

/** Löscht das eigene Konto. Abhängige Daten verschwinden über «on delete cascade». */
export default {
  fetch: withSupabase({ auth: 'user' }, async (req, { supabaseAdmin, userClaims }) => {
    if (req.method !== 'POST') return new Response(null, { status: 405 })
    if (!userClaims) return new Response(null, { status: 401 })
    const { error } = await supabaseAdmin.auth.admin.deleteUser(userClaims.id)
    if (error) {
      console.error('Kontolöschung fehlgeschlagen', error.code)
      return Response.json({ fehler: 'loeschen_fehlgeschlagen' }, { status: 500 })
    }
    return Response.json({ geloescht: true })
  }),
}
