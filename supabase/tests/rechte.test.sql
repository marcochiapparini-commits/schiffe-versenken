begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(17);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'anna@example.com'),
  ('00000000-0000-0000-0000-00000000000b', 'beat@example.com');
insert into public.notizen (nutzer_id, titel) values
  ('00000000-0000-0000-0000-00000000000b', 'Geheim von Beat');

select is((select count(*)::int from public.profile), 2, 'Profile entstehen automatisch');
select is(
  (select count(*)::int from pg_tables where schemaname = 'public' and not rowsecurity), 0,
  'Jede Tabelle in public hat RLS');

-- Als Anna angemeldet
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';

select is_empty('select * from public.notizen', 'Anna sieht fremde Notizen nicht');
select lives_ok($$insert into public.notizen (titel) values ('Von Anna')$$, 'Anna legt eigene Notiz an');
select throws_ok(
  $$insert into public.notizen (titel, nutzer_id) values ('Falsch', '00000000-0000-0000-0000-00000000000b')$$,
  '42501', null, 'Anna kann nichts unter fremdem Namen anlegen');
select is_empty(
  $$update public.notizen set titel = 'Gehackt' where titel = 'Geheim von Beat' returning 1$$,
  'Anna ändert fremde Notizen nicht');
select is_empty(
  $$delete from public.notizen where titel = 'Geheim von Beat' returning 1$$,
  'Anna löscht fremde Notizen nicht');
select is((select count(*)::int from public.profile), 1, 'Anna sieht nur ihr Profil');
select throws_ok('select * from public.ki_aufrufe', '42501', null, 'KI-Protokoll ist gesperrt');
select throws_ok(
  $$select public.ki_reservieren('00000000-0000-0000-0000-00000000000a', 'x', 'x', 0, 99, 99)$$,
  '42501', null, 'Kontingent lässt sich nicht aus der App aufrufen');

-- Ohne Anmeldung
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok('select * from public.notizen', '42501', null, 'Ohne Anmeldung kein Zugriff');

-- Kontingent und Budget
set local role service_role;
select isnt(
  public.ki_reservieren('00000000-0000-0000-0000-00000000000a', 'p.v1', 'm', 40, 2, 100), null,
  'Erster Aufruf geht durch');
select isnt(
  public.ki_reservieren('00000000-0000-0000-0000-00000000000a', 'p.v1', 'm', 40, 2, 100), null,
  'Zweiter Aufruf geht durch');
select is(
  public.ki_reservieren('00000000-0000-0000-0000-00000000000a', 'p.v1', 'm', 1, 2, 100), null,
  'Tageskontingent pro Nutzer greift');
select is(
  public.ki_reservieren('00000000-0000-0000-0000-00000000000b', 'p.v1', 'm', 40, 2, 100), null,
  'Monatsbudget der App greift');

-- Kontolöschung
reset role;
delete from auth.users where id = '00000000-0000-0000-0000-00000000000a';
select is_empty(
  $$select 1 from public.notizen where titel = 'Von Anna'$$, 'Kontolöschung entfernt die Daten');
select is(
  (select count(*)::int from public.ki_aufrufe where nutzer_id is null), 2,
  'KI-Kosten bleiben anonym erhalten');

select * from finish();
rollback;
