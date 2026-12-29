begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(44);

select is(
  (select count(*)::int from pg_tables where schemaname in ('public', 'intern') and not rowsecurity),
  0, 'Jede Tabelle hat RLS');

-- Hilfen für den Test: Aufstellungen und Ergebnisse, auch für die Rolle anon lesbar.
create temp table hilfe (name text primary key, wert jsonb);
grant all on hilfe to anon;
insert into hilfe values
  ('flotte', '[{"nr":0,"start":0,"senkrecht":false},{"nr":1,"start":20,"senkrecht":false},
    {"nr":2,"start":40,"senkrecht":false},{"nr":3,"start":60,"senkrecht":false},
    {"nr":4,"start":80,"senkrecht":true,"geheim":"x"}]');

select ok(intern.pruefe_flotte((select wert from hilfe)) is not null, 'Gültige Flotte');
select ok(intern.pruefe_flotte((select wert from hilfe))::text not like '%geheim%',
  'Fremde Angaben werden entfernt');
select is(intern.pruefe_flotte(jsonb_set((select wert from hilfe), '{0,start}', '6')), null,
  'Schiff ragt rechts hinaus');
select is(intern.pruefe_flotte(jsonb_set((select wert from hilfe), '{4,start}', '90')), null,
  'Schiff ragt unten hinaus');
select is(intern.pruefe_flotte(jsonb_set((select wert from hilfe), '{1,start}', '15')), null,
  'Schiffe berühren sich über Eck');
select is(intern.pruefe_flotte(jsonb_set((select wert from hilfe), '{1,nr}', '0')), null,
  'Schiff doppelt');
select is(intern.pruefe_flotte((select wert - 0 from hilfe)), null, 'Schiff fehlt');
select is(intern.pruefe_flotte('[1,2,3,4,5]'), null, 'Unsinn statt Schiffe');
select is(intern.pruefe_flotte(null), null, 'Gar nichts');

-- Ab hier wie die App, ohne Anmeldung.
set local role anon;
select throws_ok('select * from intern.spiele', '42501', null, 'Tabelle ist gesperrt');
select throws_ok($$select intern.hash(gen_random_uuid())$$, '42501', null,
  'Interne Funktionen sind gesperrt');

insert into hilfe select 'neu', public.spiel_erstellen('00000000-0000-0000-0000-00000000000a');
select throws_ok($$select public.spiel_beitreten('XXXXXX', gen_random_uuid())$$, 'P0001',
  'nicht_gefunden', 'Falscher Code');
insert into hilfe select 'b', public.spiel_beitreten(
  lower((select wert ->> 'code' from hilfe where name = 'neu')),
  '00000000-0000-0000-0000-00000000000b');
select is((select wert ->> 'phase' from hilfe where name = 'b'), 'aufstellen', 'Zweite Person ist dabei');
select lives_ok($$select public.spiel_beitreten((select wert ->> 'code' from hilfe where name = 'neu'),
  '00000000-0000-0000-0000-00000000000b')$$, 'Nochmals beitreten mit demselben Token geht');
select throws_ok($$select public.spiel_beitreten((select wert ->> 'code' from hilfe where name = 'neu'),
  gen_random_uuid())$$, 'P0001', 'voll', 'Dritte Person wird abgewiesen');

create function pg_temp.id() returns uuid language sql as
  $$select (wert ->> 'id')::uuid from hilfe where name = 'neu'$$;

select throws_ok($$select public.spiel_stand(pg_temp.id(), gen_random_uuid())$$, 'P0001',
  'nicht_gefunden', 'Ohne Token kein Einblick');
select throws_ok($$select public.spiel_schiessen(pg_temp.id(), '00000000-0000-0000-0000-00000000000a', 0)$$,
  'P0001', 'nicht_erlaubt', 'Vor dem Aufstellen wird nicht geschossen');
select public.spiel_aufstellen(pg_temp.id(), '00000000-0000-0000-0000-00000000000a',
  (select wert from hilfe where name = 'flotte'));
select throws_ok($$select public.spiel_aufstellen(pg_temp.id(), '00000000-0000-0000-0000-00000000000a',
  (select wert from hilfe where name = 'flotte'))$$, 'P0001', 'nicht_erlaubt',
  'Aufstellung lässt sich nicht nachträglich ändern');
select public.spiel_aufstellen(pg_temp.id(), '00000000-0000-0000-0000-00000000000b',
  (select wert from hilfe where name = 'flotte'));

-- Wer beginnt, ist Zufall. Für den Test beginnt A.
reset role;
update intern.spiele set am_zug = 1 where id = pg_temp.id();
set local role anon;

select throws_ok($$select public.spiel_schiessen(pg_temp.id(), '00000000-0000-0000-0000-00000000000b', 0)$$,
  'P0001', 'nicht_erlaubt', 'Nur wer am Zug ist, schiesst');
select is(public.spiel_schiessen(pg_temp.id(), '00000000-0000-0000-0000-00000000000a', 0) ->> 'ichAmZug',
  'true', 'Nach einem Treffer nochmals');
select throws_ok($$select public.spiel_schiessen(pg_temp.id(), '00000000-0000-0000-0000-00000000000a', 0)$$,
  'P0001', 'nicht_erlaubt', 'Dasselbe Feld nicht zweimal');
select is(public.spiel_schiessen(pg_temp.id(), '00000000-0000-0000-0000-00000000000a', 99) - 'eigeneSchiffe'
    - 'id' - 'code' - 'version',
  '{"phase":"spielen","ichAmZug":false,"gewonnen":null,"ichBereit":true,"gegnerBereit":true,
    "gegnerSchuesse":[],"meineSchuesse":[0,99],"meineTreffer":[0],"versenkt":[],"gegnerSchiffe":null,
    "gegnerWeg":false,"revanche":{"ich":false,"gegner":false}}'::jsonb,
  'Daneben wechselt den Zug, und die gegnerische Flotte bleibt geheim');

select throws_ok($$select public.spiel_revanche(pg_temp.id(), '00000000-0000-0000-0000-00000000000a')$$,
  'P0001', 'nicht_erlaubt', 'Keine Revanche mitten in der Partie');

-- B versenkt alles, zuletzt das Zweierschiff auf 80 und 90.
insert into hilfe select 'zug' || f, public.spiel_schiessen(pg_temp.id(),
    '00000000-0000-0000-0000-00000000000b', f)
  from unnest(array[0,1,2,3,4,20,21,22,23,40,41,42,60,61,62,80]) f;
select is(jsonb_array_length((select wert -> 'versenkt' from hilfe where name = 'zug80')), 4,
  'Vier Schiffe versenkt');
select is(public.spiel_schiessen(pg_temp.id(), '00000000-0000-0000-0000-00000000000b', 90) ->> 'gewonnen',
  'true', 'B gewinnt');
select is(jsonb_array_length(public.spiel_stand(pg_temp.id(), '00000000-0000-0000-0000-00000000000a')
  -> 'gegnerSchiffe'), 5, 'Am Schluss sieht A die ganze Flotte');

-- Revanche
select throws_ok($$select public.spiel_revanche(pg_temp.id(), gen_random_uuid())$$, 'P0001',
  'nicht_gefunden', 'Fremde lösen keine Revanche aus');
insert into hilfe select 'r1', public.spiel_revanche(pg_temp.id(), '00000000-0000-0000-0000-00000000000a');
select is((select wert ->> 'phase' from hilfe where name = 'r1'), 'fertig', 'Eine Person allein genügt nicht');
select is(public.spiel_revanche(pg_temp.id(), '00000000-0000-0000-0000-00000000000a') ->> 'phase',
  'fertig', 'Auch nicht, wenn sie zweimal fragt');
select is(public.spiel_stand(pg_temp.id(), '00000000-0000-0000-0000-00000000000b') -> 'revanche',
  '{"ich":false,"gegner":true}'::jsonb, 'B sieht die Anfrage');
reset role;
update intern.spiele set erstellt_am = now() - interval '23 hours';
set local role anon;
insert into hilfe select 'r2', public.spiel_revanche(pg_temp.id(), '00000000-0000-0000-0000-00000000000b');
select is((select wert - 'id' - 'code' - 'version' from hilfe where name = 'r2'),
  '{"phase":"aufstellen","ichAmZug":false,"gewonnen":null,"ichBereit":false,"gegnerBereit":false,
    "eigeneSchiffe":[],"gegnerSchuesse":[],"meineSchuesse":[],"meineTreffer":[],"versenkt":[],
    "gegnerSchiffe":null,"gegnerWeg":false,"revanche":{"ich":false,"gegner":false}}'::jsonb,
  'Wollen beide, beginnt alles von vorn');
select ok((select (n.wert ->> 'version')::int > (v.wert ->> 'version')::int from hilfe n, hilfe v
  where n.name = 'r2' and v.name = 'r1'), 'Die Version zählt weiter');
select lives_ok($$select public.spiel_aufstellen(pg_temp.id(), '00000000-0000-0000-0000-00000000000a',
  (select wert from hilfe where name = 'flotte'))$$, 'Neu aufstellen geht');
reset role;
select ok((select erstellt_am = now() from intern.spiele where id = pg_temp.id()),
  'Die 24 Stunden beginnen neu');

update intern.spiele set erstellt_am = now() - interval '25 hours';
set local role anon;
select throws_ok($$select public.spiel_stand(pg_temp.id(), '00000000-0000-0000-0000-00000000000a')$$,
  'P0001', 'nicht_gefunden', 'Nach 24 Stunden ist die Partie weg');

-- Verlassen
reset role;
update intern.spiele set erstellt_am = now();
set local role anon;
select throws_ok($$select public.spiel_verlassen(pg_temp.id(), gen_random_uuid())$$, 'P0001',
  'nicht_gefunden', 'Fremde beenden kein Spiel');
select lives_ok($$select public.spiel_verlassen(pg_temp.id(), '00000000-0000-0000-0000-00000000000a')$$,
  'A hört auf');
select is(public.spiel_stand(pg_temp.id(), '00000000-0000-0000-0000-00000000000b') ->> 'gegnerWeg',
  'true', 'B erfährt es');
select is(public.spiel_stand(pg_temp.id(), '00000000-0000-0000-0000-00000000000a') ->> 'gegnerWeg',
  'false', 'Für A ist B noch da');
select lives_ok($$select public.spiel_verlassen(pg_temp.id(), '00000000-0000-0000-0000-00000000000b')$$,
  'B hört auch auf');
select throws_ok($$select public.spiel_stand(pg_temp.id(), '00000000-0000-0000-0000-00000000000b')$$,
  'P0001', 'nicht_gefunden', 'Sind beide weg, ist die Partie gelöscht');
insert into hilfe select 'allein', public.spiel_erstellen('00000000-0000-0000-0000-00000000000c');
select lives_ok($$select public.spiel_verlassen((select (wert ->> 'id')::uuid from hilfe where name = 'allein'),
  '00000000-0000-0000-0000-00000000000c')$$, 'Aufhören, bevor jemand beitritt');
select throws_ok($$select public.spiel_beitreten((select wert ->> 'code' from hilfe where name = 'allein'),
  gen_random_uuid())$$, 'P0001', 'nicht_gefunden', 'Danach führt der Code ins Leere');

select * from finish();
rollback;
