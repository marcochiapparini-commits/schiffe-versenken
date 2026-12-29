-- Partien «Schiffe versenken» zu zweit, ohne Konto.
-- Alles Interne liegt im Schema «intern», das die API nicht ausliefert. Die App erreicht
-- ausschliesslich die fünf Funktionen am Schluss. Jede verlangt das geheime Token des Spielers.
alter default privileges in schema public revoke all on tables from anon, authenticated;

create schema intern;
revoke all on schema intern from public;

create table intern.spiele (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  phase text not null default 'warten'
    check (phase in ('warten', 'aufstellen', 'spielen', 'fertig')),
  -- Nur der Hash: Wer die Tabelle liest, kann trotzdem nicht mitspielen.
  token1 bytea not null,
  token2 bytea,
  schiffe1 jsonb,
  schiffe2 jsonb,
  schuesse1 int[] not null default '{}',
  schuesse2 int[] not null default '{}',
  am_zug smallint check (am_zug in (1, 2)),
  sieger smallint check (sieger in (1, 2)),
  version int not null default 1,
  erstellt_am timestamptz not null default now()
);
create index spiele_alter on intern.spiele (erstellt_am);

-- Zusätzliche Sicherung: RLS ohne Policy sperrt die Tabelle, selbst wenn je Rechte dazukämen.
alter table intern.spiele enable row level security;

create function intern.hash(p_token uuid) returns bytea
language sql immutable set search_path = '' as $$
  select sha256(convert_to(p_token::text, 'UTF8'))
$$;

-- Schiff: {"nr": 0–4, "start": 0–99, "senkrecht": bool}. Feld = Zeile * 10 + Spalte.
-- Dieselben Regeln wie in src/features/spiel/regeln.ts.
create function intern.laenge(p_nr int) returns int
language sql immutable set search_path = '' as $$
  select (array[5, 4, 3, 3, 2])[p_nr + 1]
$$;

create function intern.felder(p_schiff jsonb) returns int[]
language sql immutable set search_path = '' as $$
  select array_agg(
    (p_schiff ->> 'start')::int + i * case when (p_schiff ->> 'senkrecht')::boolean then 10 else 1 end
    order by i)
  from generate_series(0, intern.laenge((p_schiff ->> 'nr')::int) - 1) i
$$;

create function intern.alle_felder(p_schiffe jsonb) returns int[]
language sql immutable set search_path = '' as $$
  select array_agg(feld) from jsonb_array_elements(p_schiffe) s, unnest(intern.felder(s)) feld
$$;

-- Prüft die Aufstellung und gibt sie nur mit den erlaubten Angaben zurück; null = ungültig.
create function intern.pruefe_flotte(p_schiffe jsonb) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare
  s jsonb;
  sauber jsonb;
begin
  if jsonb_typeof(p_schiffe) is distinct from 'array' or jsonb_array_length(p_schiffe) <> 5 then
    return null;
  end if;
  for s in select * from jsonb_array_elements(p_schiffe) loop
    if jsonb_typeof(s) <> 'object'
      or (s ->> 'nr') is null or (s ->> 'nr') !~ '^[0-4]$'
      or (s ->> 'start') is null or (s ->> 'start') !~ '^[0-9]{1,2}$'
      or jsonb_typeof(s -> 'senkrecht') is distinct from 'boolean' then
      return null;
    end if;
    -- Darf unten und rechts nicht über den Rand ragen.
    if (case when (s ->> 'senkrecht')::boolean then (s ->> 'start')::int / 10
        else (s ->> 'start')::int % 10 end) + intern.laenge((s ->> 'nr')::int) > 10 then
      return null;
    end if;
  end loop;

  select jsonb_agg(jsonb_build_object(
      'nr', (e ->> 'nr')::int, 'start', (e ->> 'start')::int,
      'senkrecht', (e ->> 'senkrecht')::boolean) order by (e ->> 'nr')::int)
    into sauber from jsonb_array_elements(p_schiffe) e;

  if (select count(distinct e ->> 'nr') from jsonb_array_elements(sauber) e) <> 5 then
    return null;
  end if;
  -- Schiffe dürfen sich nicht berühren, auch nicht über Eck.
  if exists (
    select 1
    from jsonb_array_elements(sauber) a, jsonb_array_elements(sauber) b,
      unnest(intern.felder(a)) fa, unnest(intern.felder(b)) fb
    where a ->> 'nr' < b ->> 'nr'
      and abs(fa / 10 - fb / 10) <= 1 and abs(fa % 10 - fb % 10) <= 1
  ) then
    return null;
  end if;
  return sauber;
end $$;

create function intern.versenkt(p_schiffe jsonb, p_schuesse int[]) returns jsonb
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_agg(s), '[]')
  from jsonb_array_elements(p_schiffe) s
  where intern.felder(s) <@ p_schuesse
$$;

-- Was ein Spieler sehen darf. Einzige Stelle, die Spieldaten nach aussen gibt:
-- Von der gegnerischen Flotte nur Treffer und Versenktes, alles erst am Schluss.
create function intern.sicht(p intern.spiele, p_spieler int) returns jsonb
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
    'gegnerSchiffe', case when p.phase = 'fertig' then fremde end
  );
end $$;

-- Lädt die Partie des Token-Inhabers und sperrt sie, damit Züge nacheinander laufen.
-- Partien älter als 24 Stunden gelten als gelöscht, auch wenn sie noch nicht aufgeräumt sind.
create function intern.lade(p_id uuid, p_token uuid) returns intern.spiele
language plpgsql set search_path = '' as $$
declare
  p intern.spiele;
begin
  select * into p from intern.spiele
    where id = p_id and erstellt_am > now() - interval '24 hours'
      and intern.hash(p_token) in (token1, token2)
    for update;
  if not found then raise exception 'nicht_gefunden'; end if;
  return p;
end $$;

create function intern.spieler(p intern.spiele, p_token uuid) returns int
language sql immutable set search_path = '' as $$
  select case when p.token1 = intern.hash(p_token) then 1 else 2 end
$$;

-- Meldet beiden Handys nur «es gibt etwas Neues». Den Stand holt jedes selbst ab.
create function intern.melde(p intern.spiele) returns void
language sql set search_path = '' as $$
  select realtime.send(
    jsonb_build_object('version', p.version), 'stand', 'partie:' || p.id::text, false)
$$;

-- Ab hier: die Schnittstelle der App ---------------------------------------------------

create function public.spiel_erstellen(p_token uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  p intern.spiele;
  -- Ohne 0/O und 1/I/L, damit sich der Code gut vorlesen lässt.
  zeichen constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  neuer_code text;
begin
  if p_token is null then raise exception 'ungueltig'; end if;
  delete from intern.spiele where erstellt_am < now() - interval '24 hours';
  -- Schutz vor Missbrauch: Mehr gleichzeitige Partien braucht ein Spiel unter Freunden nicht.
  if (select count(*) from intern.spiele) >= 5000 then raise exception 'ausgelastet'; end if;
  loop
    select string_agg(substr(zeichen, 1 + get_byte(b, i) % length(zeichen), 1), '')
      into neuer_code
      from (select uuid_send(gen_random_uuid()) as b) z, generate_series(0, 5) i;
    insert into intern.spiele (code, token1) values (neuer_code, intern.hash(p_token))
      on conflict (code) do nothing returning * into p;
    exit when found;
  end loop;
  return intern.sicht(p, 1);
end $$;

create function public.spiel_beitreten(p_code text, p_token uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  p intern.spiele;
begin
  if p_token is null then raise exception 'ungueltig'; end if;
  select * into p from intern.spiele
    where code = upper(trim(p_code)) and erstellt_am > now() - interval '24 hours'
    for update;
  if not found then raise exception 'nicht_gefunden'; end if;
  -- Gleiches Token nochmals: Die erste Antwort ging unterwegs verloren.
  if intern.hash(p_token) in (p.token1, p.token2) then
    return intern.sicht(p, intern.spieler(p, p_token));
  end if;
  if p.token2 is not null then raise exception 'voll'; end if;
  update intern.spiele
    set token2 = intern.hash(p_token), phase = 'aufstellen', version = version + 1
    where id = p.id returning * into p;
  perform intern.melde(p);
  return intern.sicht(p, 2);
end $$;

create function public.spiel_stand(p_id uuid, p_token uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  p intern.spiele;
begin
  select * into p from intern.spiele
    where id = p_id and erstellt_am > now() - interval '24 hours'
      and intern.hash(p_token) in (token1, token2);
  if not found then raise exception 'nicht_gefunden'; end if;
  return intern.sicht(p, intern.spieler(p, p_token));
end $$;

create function public.spiel_aufstellen(p_id uuid, p_token uuid, p_schiffe jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  p intern.spiele := intern.lade(p_id, p_token);
  ich int := intern.spieler(p, p_token);
  flotte jsonb := intern.pruefe_flotte(p_schiffe);
begin
  if flotte is null then raise exception 'ungueltig'; end if;
  if p.phase not in ('warten', 'aufstellen')
    or (case ich when 1 then p.schiffe1 else p.schiffe2 end) is not null then
    raise exception 'nicht_erlaubt';
  end if;
  update intern.spiele set
    schiffe1 = case ich when 1 then flotte else schiffe1 end,
    schiffe2 = case ich when 2 then flotte else schiffe2 end,
    version = version + 1
    where id = p.id returning * into p;
  if p.schiffe1 is not null and p.schiffe2 is not null then
    update intern.spiele set phase = 'spielen', am_zug = 1 + floor(random() * 2)::int
      where id = p.id returning * into p;
  end if;
  perform intern.melde(p);
  return intern.sicht(p, ich);
end $$;

create function public.spiel_schiessen(p_id uuid, p_token uuid, p_feld int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  p intern.spiele := intern.lade(p_id, p_token);
  ich int := intern.spieler(p, p_token);
  ziel int[];
  meine int[];
  treffer boolean;
  gewonnen boolean;
begin
  if p.phase <> 'spielen' or p.am_zug <> ich then raise exception 'nicht_erlaubt'; end if;
  if p_feld is null or p_feld not between 0 and 99 then raise exception 'ungueltig'; end if;
  ziel := intern.alle_felder(case ich when 1 then p.schiffe2 else p.schiffe1 end);
  meine := case ich when 1 then p.schuesse1 else p.schuesse2 end;
  if p_feld = any (meine) then raise exception 'nicht_erlaubt'; end if;

  meine := meine || p_feld;
  treffer := p_feld = any (ziel);
  gewonnen := ziel <@ meine;
  update intern.spiele set
    schuesse1 = case ich when 1 then meine else schuesse1 end,
    schuesse2 = case ich when 2 then meine else schuesse2 end,
    -- Nach einem Treffer darf man nochmals.
    am_zug = case when treffer then ich else 3 - ich end,
    phase = case when gewonnen then 'fertig' else 'spielen' end,
    sieger = case when gewonnen then ich end,
    version = version + 1
    where id = p.id returning * into p;
  perform intern.melde(p);
  return intern.sicht(p, ich);
end $$;

-- Supabase gibt neue Funktionen von sich aus frei. Darum alles entziehen und gezielt erteilen.
revoke execute on all functions in schema intern from public, anon, authenticated;
revoke execute on function
  public.spiel_erstellen(uuid), public.spiel_beitreten(text, uuid), public.spiel_stand(uuid, uuid),
  public.spiel_aufstellen(uuid, uuid, jsonb), public.spiel_schiessen(uuid, uuid, int)
  from public, authenticated;
grant execute on function
  public.spiel_erstellen(uuid), public.spiel_beitreten(text, uuid), public.spiel_stand(uuid, uuid),
  public.spiel_aufstellen(uuid, uuid, jsonb), public.spiel_schiessen(uuid, uuid, int)
  to anon;
