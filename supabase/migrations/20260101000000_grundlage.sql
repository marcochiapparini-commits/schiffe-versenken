-- Grundlage: Profile und die Beispielfunktion «Notizen».
-- Neue Tabellen sind über die API erst erreichbar, wenn hier Rechte vergeben werden
-- (auto_expose_new_tables = false). Jede Tabelle braucht darum: RLS, Policies und GRANTs.
-- Die nächste Zeile erzwingt das auch in Projekten mit der alten, offenen Voreinstellung.
alter default privileges in schema public revoke all on tables from anon, authenticated;

create function public.setze_geaendert_am() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.geaendert_am := now();
  return new;
end $$;

create table public.profile (
  id uuid primary key references auth.users (id) on delete cascade,
  anzeigename text check (char_length(anzeigename) <= 80),
  -- Zustimmung, eigene Texte an den KI-Anbieter zu senden. null = nicht erteilt.
  ki_einwilligung_am timestamptz,
  erstellt_am timestamptz not null default now(),
  geaendert_am timestamptz not null default now()
);

create trigger profile_geaendert before update on public.profile
  for each row execute function public.setze_geaendert_am();

-- Legt zu jedem neuen Konto automatisch ein Profil an.
create function public.lege_profil_an() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profile (id) values (new.id);
  return new;
end $$;
revoke execute on function public.lege_profil_an() from public, anon, authenticated;

create trigger neues_konto after insert on auth.users
  for each row execute function public.lege_profil_an();

create table public.notizen (
  id uuid primary key default gen_random_uuid(),
  nutzer_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  titel text not null check (char_length(titel) between 1 and 120),
  text text not null default '' check (char_length(text) <= 4000),
  erstellt_am timestamptz not null default now(),
  geaendert_am timestamptz not null default now()
);

create index notizen_nutzer on public.notizen (nutzer_id, erstellt_am desc);
create trigger notizen_geaendert before update on public.notizen
  for each row execute function public.setze_geaendert_am();

alter table public.profile enable row level security;
alter table public.notizen enable row level security;

create policy "Eigenes Profil lesen" on public.profile
  for select to authenticated using (id = (select auth.uid()));
create policy "Eigenes Profil ändern" on public.profile
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "Eigene Notizen lesen" on public.notizen
  for select to authenticated using (nutzer_id = (select auth.uid()));
create policy "Eigene Notizen anlegen" on public.notizen
  for insert to authenticated with check (nutzer_id = (select auth.uid()));
create policy "Eigene Notizen ändern" on public.notizen
  for update to authenticated
  using (nutzer_id = (select auth.uid())) with check (nutzer_id = (select auth.uid()));
create policy "Eigene Notizen löschen" on public.notizen
  for delete to authenticated using (nutzer_id = (select auth.uid()));

grant select on public.profile to authenticated;
grant update (anzeigename, ki_einwilligung_am) on public.profile to authenticated;
grant select, insert, update, delete on public.notizen to authenticated;
grant all on public.profile, public.notizen to service_role;
