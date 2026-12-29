-- Wer das Spiel beendet, sagt es der anderen Person. Sonst wartet sie vergeblich.
alter table intern.spiele
  add column weg1 boolean not null default false,
  add column weg2 boolean not null default false;

-- Wie bisher, neu mit «gegnerWeg».
create or replace function intern.sicht(p intern.spiele, p_spieler int) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  eigene jsonb := case p_spieler when 1 then p.schiffe1 else p.schiffe2 end;
  fremde jsonb := case p_spieler when 1 then p.schiffe2 else p.schiffe1 end;
  meine int[] := case p_spieler when 1 then p.schuesse1 else p.schuesse2 end;
  seine int[] := case p_spieler when 1 then p.schuesse2 else p.schuesse1 end;
begin
  return jsonb_build_object(
    'id', p.id,
    'code', p.code,
    'version', p.version,
    'phase', p.phase,
    'ichAmZug', p.phase = 'spielen' and p.am_zug = p_spieler,
    'gewonnen', case when p.phase = 'fertig' then p.sieger = p_spieler end,
    'ichBereit', eigene is not null,
    'gegnerBereit', fremde is not null,
    'eigeneSchiffe', coalesce(eigene, '[]'),
    'gegnerSchuesse', to_jsonb(seine),
    'meineSchuesse', to_jsonb(meine),
    'meineTreffer', case when p.phase in ('spielen', 'fertig') then (
      select coalesce(jsonb_agg(f order by n), '[]')
      from unnest(meine) with ordinality as m (f, n)
      where f = any (intern.alle_felder(fremde))) else '[]' end,
    'versenkt', case when p.phase in ('spielen', 'fertig')
      then intern.versenkt(fremde, meine) else '[]' end,
    'gegnerSchiffe', case when p.phase = 'fertig' then fremde end,
    'gegnerWeg', case p_spieler when 1 then p.weg2 else p.weg1 end,
    'revanche', jsonb_build_object(
      'ich', case p_spieler when 1 then p.revanche1 else p.revanche2 end,
      'gegner', case p_spieler when 1 then p.revanche2 else p.revanche1 end)
  );
end $$;

create function public.spiel_verlassen(p_id uuid, p_token uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  p intern.spiele := intern.lade(p_id, p_token);
  ich int := intern.spieler(p, p_token);
begin
  -- Ist sonst niemand mehr dabei, braucht es die Partie nicht mehr.
  if p.token2 is null or (case ich when 1 then p.weg2 else p.weg1 end) then
    delete from intern.spiele where id = p.id;
    return;
  end if;
  update intern.spiele set
    weg1 = weg1 or ich = 1,
    weg2 = weg2 or ich = 2,
    version = version + 1
    where id = p.id returning * into p;
  perform intern.melde(p);
end $$;

revoke execute on function public.spiel_verlassen(uuid, uuid) from public, authenticated;
grant execute on function public.spiel_verlassen(uuid, uuid) to anon;
