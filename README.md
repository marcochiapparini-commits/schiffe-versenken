# App-Vorlage

Startpunkt für neue Apps nach dem Masterkonzept App-Entwicklung 2.0: React, TypeScript, Tailwind CSS, Supabase, Netlify.

## Neue App starten

1. **Repo erstellen:** Auf GitHub «Use this template» wählen, dann «Create a new repository», privat.
2. **Prompt 0 ausführen:** Das neue Repo in Claude Code öffnen und `/phase 0 Meine App-Idee in zwei bis drei Sätzen` eingeben. Claude schlägt die Stufe S, M oder L vor.
3. **Stufe freigeben:** Claude setzt danach App-Namen und Stufe ein und legt die Pflichtdokumente an.
4. **Dienste verbinden:** Netlify und Supabase nach [docs/einrichtung.md](docs/einrichtung.md), spätestens in Phase 4.

Danach geht es Phase für Phase weiter, jeweils nach deiner Freigabe. Welche Phasen und Dokumente zu welcher Stufe gehören, steht in [docs/leitfaden.md](docs/leitfaden.md).

## Lokal ausprobieren

```sh
npm install
npm run dev
```

Das läuft ohne Konto und ohne Schlüssel; Daten bleiben im Browser. Für Datenbank, Anmeldung und KI braucht es Supabase, siehe [docs/einrichtung.md](docs/einrichtung.md).

## Was drin ist

- Beispielfunktion «Notizen» als Muster für ein Modul mit allen Zuständen, in Deutsch und Englisch
- Anmeldung per E-Mail-Link, Kontolöschung, Zugriffsrechte in der Datenbank
- KI-Beispiel mit versionierten Prompts, Einwilligung, Tageskontingent, Monatsbudget und Moderation
- Einwilligung vor Fehlerüberwachung (Sentry)
- Tests für Logik, Komponenten, Abläufe, Barrierefreiheit, Zugriffsrechte und KI-Ausgaben
- Prüfungen bei jeder Änderung auf GitHub, Vorschau je Pull Request über Netlify
- Dokumentvorlagen für S, M und L sowie die neun Phasen-Prompts

Die Regeln für die Entwicklung mit KI stehen in [CLAUDE.md](CLAUDE.md).

## Vorlage pflegen

Verbesserungen aus einem Projekt als Pull Request hierher zurückbringen. Bestehende Apps übernehmen sie nicht automatisch.
