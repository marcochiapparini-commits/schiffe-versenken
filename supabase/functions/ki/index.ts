import Anthropic from '@anthropic-ai/sdk'
import { withSupabase } from '@supabase/server'
import { bearbeite, type Konto } from '../_shared/ki/ablauf.ts'
import { anthropicAnbieter } from '../_shared/ki/anbieter.ts'

const zahl = (name: string, standard: number) => {
  const wert = Number(Deno.env.get(name) || standard)
  if (!Number.isFinite(wert) || wert < 0) throw new Error(`${name} ist keine gültige Zahl`)
  return wert
}
const AUFRUFE_PRO_TAG = zahl('KI_AUFRUFE_PRO_NUTZER_UND_TAG', 20)
const MONATSBUDGET_USD = zahl('KI_MONATSBUDGET_USD', 20)

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, { supabaseAdmin, userClaims }) => {
    if (req.method !== 'POST') return new Response(null, { status: 405 })
    if (!userClaims) return new Response(null, { status: 401 })
    const nutzer = userClaims.id

    const konto: Konto = {
      async hatEingewilligt() {
        const { data, error } = await supabaseAdmin
          .from('profile')
          .select('ki_einwilligung_am')
          .eq('id', nutzer)
          .single()
        if (error) throw error
        return data.ki_einwilligung_am !== null
      },
      async reserviere(prompt, modell, hoechstkosten) {
        const { data, error } = await supabaseAdmin.rpc('ki_reservieren', {
          p_nutzer: nutzer,
          p_prompt: prompt,
          p_modell: modell,
          p_hoechstkosten_mikro_usd: hoechstkosten,
          p_aufrufe_pro_tag: AUFRUFE_PRO_TAG,
          p_monatsbudget_mikro_usd: Math.round(MONATSBUDGET_USD * 1_000_000),
        })
        if (error) throw error
        return data
      },
      async rechneAb(id, status, verbrauch) {
        const { error } = await supabaseAdmin
          .from('ki_aufrufe')
          .update({
            status,
            ...(verbrauch && {
              kosten_mikro_usd: verbrauch.kostenMikroUsd,
              tokens_ein: verbrauch.tokensEin,
              tokens_aus: verbrauch.tokensAus,
            }),
          })
          .eq('id', id)
        if (error) throw error
      },
    }

    const anfrage: unknown = await req.json().catch(() => null)
    const { status, ...inhalt } = await bearbeite(
      anfrage,
      anthropicAnbieter(new Anthropic()),
      konto,
    )
    return Response.json(inhalt, { status })
  }),
}
