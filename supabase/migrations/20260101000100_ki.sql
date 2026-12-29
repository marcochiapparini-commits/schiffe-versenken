-- KI-Verbrauch: Protokoll, Tageskontingent pro Nutzer und Monatsbudget für die ganze App.
-- Nur die Edge Function (service_role) hat Zugriff. Inhalte werden bewusst nicht gespeichert.

create table public.ki_aufrufe (
  id uuid primary key default gen_random_uuid(),
  -- Bleibt nach einer Kontolöschung anonym erhalten, damit das Monatsbudget stimmt.
  nutzer_id uuid references auth.users (id) on delete set null,
  prompt text not null,
  modell text not null,
  status text not null default 'reserviert'
    check (status in ('reserviert', 'ok', 'abgelehnt', 'fehler')),
  -- Millionstel US-Dollar. Bis zur Abrechnung steht hier der höchstmögliche Betrag.
  kosten_mikro_usd bigint not null check (kosten_mikro_usd >= 0),
  tokens_ein integer not null default 0,
  tokens_aus integer not null default 0,
  erstellt_am timestamptz not null default now()
);

create index ki_aufrufe_nutzer on public.ki_aufrufe (nutzer_id, erstellt_am);
create index ki_aufrufe_zeit on public.ki_aufrufe (erstellt_am);
alter table public.ki_aufrufe enable row level security;
grant all on public.ki_aufrufe to service_role;

-- Prüft beide Limits und reserviert den Höchstbetrag in einem Schritt. Der Lock verhindert,
-- dass gleichzeitige Anfragen das Limit überschreiten. Ergebnis null = Limit erreicht.
create function public.ki_reservieren(
  p_nutzer uuid,
  p_prompt text,
  p_modell text,
  p_hoechstkosten_mikro_usd bigint,
  p_aufrufe_pro_tag integer,
  p_monatsbudget_mikro_usd bigint
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  perform pg_advisory_xact_lock(hashtext('ki_reservieren'));

  if (select count(*) from public.ki_aufrufe
      where nutzer_id = p_nutzer
        and erstellt_am >= date_trunc('day', now(), 'Europe/Zurich')) >= p_aufrufe_pro_tag then
    return null;
  end if;

  if (select coalesce(sum(kosten_mikro_usd), 0) from public.ki_aufrufe
      where erstellt_am >= date_trunc('month', now(), 'Europe/Zurich'))
     + p_hoechstkosten_mikro_usd > p_monatsbudget_mikro_usd then
    return null;
  end if;

  insert into public.ki_aufrufe (nutzer_id, prompt, modell, kosten_mikro_usd)
  values (p_nutzer, p_prompt, p_modell, p_hoechstkosten_mikro_usd)
  returning id into v_id;
  return v_id;
end $$;

revoke execute on function
  public.ki_reservieren(uuid, text, text, bigint, integer, bigint) from public, anon, authenticated;
grant execute on function
  public.ki_reservieren(uuid, text, text, bigint, integer, bigint) to service_role;
