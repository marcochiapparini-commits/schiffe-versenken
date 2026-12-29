# Dienste einrichten

Auf Stufe S ohne Datenbank genügen die Schritte 1 und 2.

## 1. GitHub

- **Vorlagen-Repo, einmalig:** Settings > General > «Template repository» ankreuzen.
- **Jede App:** Settings > Branches > Regel für `main`: Pull Request verlangen und die vier CI-Prüfungen als Pflicht setzen. Bei privaten Repos braucht das einen bezahlten GitHub-Plan. Ohne ihn gilt die Regel aus `CLAUDE.md`, sie wird aber nicht erzwungen.

## 2. Netlify

1. «Add new project» > «Import an existing project» und das Repo auswählen. Die Einstellungen kommen aus `netlify.toml`.
2. Ab jetzt erhält jeder Pull Request eine eigene Vorschau. `main` ist die veröffentlichte Version.

## 3. Supabase

Stufe M: ein Projekt für Production und eines mit Testdaten für die Vorschau. Stufe L: ebenso, Staging als vollwertige Umgebung.

1. Projekte anlegen, Region passend zum Datenschutzkonzept (z. B. Zürich oder Frankfurt).
2. In Netlify unter «Environment variables» `VITE_SUPABASE_URL` und `VITE_SUPABASE_PUBLISHABLE_KEY` setzen, mit unterschiedlichen Werten für «Production» und «Deploy Previews».
3. In Supabase unter Authentication > URL Configuration die eigene Adresse und das Muster für Vorschauen eintragen: `https://deploy-preview-*--DEINE-SEITE.netlify.app/**`.
4. Für echte Nutzer einen eigenen Mailversand hinterlegen (z. B. Resend), der eingebaute ist nur zum Testen gedacht.
5. In GitHub unter Settings > Secrets and variables > Actions anlegen: `SUPABASE_ACCESS_TOKEN` sowie `SUPABASE_DB_PASSWORD_STAGING`, `SUPABASE_PROJECT_REF_STAGING`, `SUPABASE_DB_PASSWORD_PRODUCTION` und `SUPABASE_PROJECT_REF_PRODUCTION`.
6. Actions > «Supabase ausrollen» spielt Migrationen und Edge Functions auf. Immer zuerst Staging.

## 4. KI

1. Schlüssel beim Anbieter erstellen und dort ein Ausgabenlimit setzen, als zweite Sicherung neben dem Limit der App.
2. `supabase/functions/.env.example` nach `supabase/functions/.env` kopieren und ausfüllen.
3. Je Projekt hochladen: `npx supabase secrets set --env-file supabase/functions/.env --project-ref REF`
4. Für Evals auf GitHub: Secret `ANTHROPIC_API_KEY` unter Settings > Secrets and variables > Actions.

Das voreingestellte Modell Claude Opus 5.6 verlangt, dass Anthropic Anfragen 30 Tage aufbewahrt. Das gehört in die Datenschutzerklärung.

KI auf Stufe S, also ohne Konten: In Supabase «Anonymous sign-ins» einschalten und in der App `signInAnonymously()` aufrufen. Dann gelten Kontingent und Monatsbudget auch dort. Dazu den Captcha-Schutz einschalten, sonst lassen sich beliebig viele anonyme Konten erzeugen; das Monatsbudget begrenzt den Schaden in jedem Fall.

## 5. Sentry (optional)

`VITE_SENTRY_DSN` in Netlify setzen. Die App fragt dann zuerst nach der Einwilligung.

## Lokal mit Datenbank

Braucht [Docker](https://docs.docker.com/get-started/get-docker/).

1. `npm run db:start` zeigt URL und Publishable Key an.
2. `.env.example` nach `.env.local` kopieren und beide Werte eintragen.
3. `npm run dev`, bei Bedarf in einem zweiten Fenster `npm run functions`.
4. Anmeldemails erscheinen unter http://127.0.0.1:54324.
