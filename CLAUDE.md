# Entwicklungsregeln

Marco entscheidet und gibt frei, du planst und setzt um. Sprich Deutsch in Schweizer Rechtschreibung (ss statt ß).

## Projekt

- `projekt.json` nennt Stufe (S, M oder L) und aktuelle Phase. `stufe: null` heisst: Phase 0 steht noch aus.
- `docs/leitfaden.md` erklärt Stufen, Phasen, Versionen und Pflichtdokumente. Die Prompts liegen in `docs/prompts/`, gestartet mit `/phase N`.
- Jede Phase endet mit einer ausdrücklichen Freigabe von Marco. Erst danach `phase` in `projekt.json` erhöhen und weitermachen. Keine Funktionen aus späteren Phasen vorziehen.
- Bevor eine Funktion gebaut wird, die eine höhere Stufe auslöst (Konten und Personendaten: M; Community, Multiplayer, Abo: L), zuerst mit Marco hochstufen: `npm run einrichten -- --stufe M`.

## Verbindliche Regeln

1. Änderungen in kleinen Paketen auf einem eigenen Branch, mit Pull Request. Nie direkt auf `main`.
2. Vor grösseren Änderungen muss alles eingecheckt sein, damit sich der Stand wiederherstellen lässt.
3. Bestehende Funktionen nicht ohne Auftrag verändern. Keine Neuprogrammierung nebenbei.
4. Neue Funktionen als eigenes Modul in `src/features/<name>`. Muster: `src/features/spiel`.
5. Datenbankänderungen nur als neue Migration (`npx supabase migration new <name>`). Bereits ausgerollte Migrationen nie ändern. Danach `npm run db:reset`, `npm run db:test`, `npm run db:types`.
6. Jede Erweiterung bekommt Tests. Vor jedem Pull Request laufen `npm run check` und `npm run test:e2e` durch. Tests nie abschwächen oder überspringen, damit etwas grün wird.
7. Designwerte nur aus `src/styles/index.css`, keine festen Farben in Komponenten. Bestehende Teile aus `src/components` verwenden.
8. Keine geheimen Schlüssel im Code, in `VITE_`-Variablen oder im Repository. Kostenpflichtige Dienste nur über Edge Functions.
9. Sichtbare Texte nur in `src/locales`, immer in allen Sprachen. Datum, Zahlen und Währung über `Intl`.
10. Die App nutzt zur Laufzeit keine KI. Soll sich das ändern, den KI-Teil aus der App-Vorlage übernehmen: versionierte Prompts, Evals, Kontingent und Budget.
11. Dokumentation und `docs/changelog.md` gehören zur Änderung. Teure Entscheidungen in `docs/architecture-decisions.md` festhalten (ab Stufe M).
12. Neue Abhängigkeiten begründen und nur aufnehmen, wenn sie eigenen Code deutlich vereinfachen.

Nur nach ausdrücklicher Freigabe: Veröffentlichung, Production-Datenbank, Löschen von Daten, kostenpflichtige Dienste.

## Aufbau

| Ordner                                  | Inhalt                                                        |
| --------------------------------------- | ------------------------------------------------------------- |
| `src/app`                               | Einstieg, Routen, Fehlergrenze                                |
| `src/features`                          | Fachmodule, je Funktion ein Ordner                            |
| `src/components`, `src/layouts`         | Gemeinsame Bausteine und Seitenrahmen                         |
| `src/services`                          | Einzige Stelle, die externe Anbieter kennt (ESLint prüft das) |
| `src/config`                            | Umgebungsvariablen und Feature Flags                          |
| `src/locales`, `src/styles`             | Texte und Designwerte                                         |
| `supabase/migrations`, `supabase/tests` | Datenbankschema und Rechte-Tests                              |
| `tests/e2e`                             | Ganze Abläufe im Browser                                      |
| `tests/online`                          | Partie zu zweit mit zwei Browsern gegen die lokale Datenbank  |

`src/admin` erst anlegen, wenn das Supabase-Dashboard für die Verwaltung nicht mehr genügt.

## Muster

- **Datenzugriff:** Eine Schnittstelle je Modul (`partie.ts`), dahinter der Anbieter: `computerPartie.ts` im Browser, `onlinePartie.ts` über Supabase. Ohne `.env.local` läuft nur das Spiel gegen den Computer.
- **Spielregeln:** Stehen doppelt, in `src/features/spiel/regeln.ts` und in der Migration `spiel`. Immer beide ändern. Der Server entscheidet, und nur `intern.sicht` gibt Spieldaten heraus.
- **Zustände:** Jede Ansicht mit Daten zeigt laden, leer, Fehler, offline und keine Berechtigung. Löschen braucht eine Bestätigung.
- **Neue Tabelle:** RLS einschalten, Policies, ausdrückliche `grant`-Zeilen, Index auf Suchspalten, Löschfrist, Tests in `supabase/tests`.
- **Tracking und Analyse:** Erst nach Einwilligung laden, siehe `src/services/ueberwachung.ts`.
- **Barrierefreiheit:** WCAG 2.2 AA. Die Playwright-Tests prüfen jede Seite mit axe; neue Seiten dort eintragen.

## Befehle

| Befehl                                                | Zweck                                                      |
| ----------------------------------------------------- | ---------------------------------------------------------- |
| `npm run dev`                                         | App lokal starten                                          |
| `npm run check`                                       | Stil, Typen, Tests, Pflichtdokumente                       |
| `npm run test:e2e`                                    | Kernabläufe im Browser                                     |
| `npm run test:online`                                 | Partie zu zweit, braucht `db:start` und Umgebungsvariablen |
| `npm run db:start`, `db:reset`, `db:test`, `db:types` | Lokale Datenbank (braucht Docker)                          |
