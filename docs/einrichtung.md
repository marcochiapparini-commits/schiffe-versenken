# Dienste einrichten

Auf Stufe S ohne Datenbank genügen die Schritte 1 und 2.

## 1. GitHub

- **Vorlagen-Repo, einmalig:** Settings > General > «Template repository» ankreuzen.
- **Jede App:** Settings > Branches > Regel für `main`: Pull Request verlangen und die vier CI-Prüfungen als Pflicht setzen. Bei privaten Repos braucht das einen bezahlten GitHub-Plan. Ohne ihn gilt die Regel aus `CLAUDE.md`, sie wird aber nicht erzwungen.

## 2. Netlify

1. «Add new project» > «Import an existing project» und das Repo auswählen. Die Einstellungen kommen aus `netlify.toml`.
2. Ab jetzt erhält jeder Pull Request eine eigene Vorschau. `main` ist die veröffentlichte Version.

## 3. Supabase

Das Projekt «schiffe-versenken» in Zürich dient auf Stufe S für Vorschau und Betrieb.

1. Projekte anlegen, Region passend zum Datenschutzkonzept (z. B. Zürich oder Frankfurt).
2. In Netlify unter «Environment variables» `VITE_SUPABASE_URL` und `VITE_SUPABASE_PUBLISHABLE_KEY` setzen, mit unterschiedlichen Werten für «Production» und «Deploy Previews».
3. In GitHub unter Settings > Secrets and variables > Actions anlegen: `SUPABASE_ACCESS_TOKEN` sowie `SUPABASE_DB_PASSWORD_STAGING`, `SUPABASE_PROJECT_REF_STAGING`, `SUPABASE_DB_PASSWORD_PRODUCTION` und `SUPABASE_PROJECT_REF_PRODUCTION`.
4. Actions > «Supabase ausrollen» spielt Migrationen auf. Immer zuerst Staging.

## 4. Sentry (optional)

`VITE_SENTRY_DSN` in Netlify setzen. Die App fragt dann zuerst nach der Einwilligung.

## Lokal mit Datenbank

Braucht [Docker](https://docs.docker.com/get-started/get-docker/).

1. `npm run db:start` zeigt URL und Publishable Key an.
2. `.env.example` nach `.env.local` kopieren und beide Werte eintragen.
3. `npm run dev`.
4. `npm run test:online` mit denselben zwei Werten als Umgebungsvariablen spielt eine Partie zu zweit.
