# Changelog

Neueste Version zuoberst. Je Version: Neu, Geändert, Behoben, Entfernt. Auch neue Prompt-Versionen und Migrationen eintragen.

## Unveröffentlicht

- Phase 4 von Marco freigegeben, Projekt in Phase 8.

## 0.2.0 (29.12.2026)

- Projekt aus der App-Vorlage erstellt.
- Phase 0: Stufe S mit Ausnahme für Multiplayer zu zweit über Spielcode, Kurzkonzept geschrieben.

### Neu

- Spiel gegen den Computer und zu zweit über Link oder Code, mit serverseitig geprüften Zügen.
- Fotorealistische Bilder, Geräusche für daneben, getroffen und versenkt, Ton-Schalter.
- Migration `20261229111009_spiel`: Tabelle `intern.spiele` und fünf Funktionen `spiel_*`. Ausgerollt im Supabase-Projekt «schiffe-versenken».
- `npm run test:online` spielt eine ganze Partie mit zwei Browsern.

### Entfernt

- Aus der Vorlage: Notizen, Konto und Anmeldung, KI-Teil mit Edge Functions und Evals sowie deren Migrationen (nie ausgerollt).
