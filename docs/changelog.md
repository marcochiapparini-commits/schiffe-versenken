# Changelog

Neueste Version zuoberst. Je Version: Neu, Geändert, Behoben, Entfernt. Auch neue Prompt-Versionen und Migrationen eintragen.

## Unveröffentlicht

- Phase 4 von Marco freigegeben, Projekt in Phase 8.

### Neu

- Spielfeld in 3D: gekipptes Meer, Schiffe mit Höhe. Eine Kanonenkugel fliegt im Bogen zum gewählten Feld, erst beim Einschlag steht der Ausgang fest. Wer im Handy «Bewegung reduzieren» eingestellt hat, sieht das Ergebnis sofort.
- «Revanche» nach einer Partie zu zweit: Wollen beide, beginnt eine neue Runde ohne neuen Link.
- Migration `20261229180041_revanche`: zwei Spalten und die Funktion `spiel_revanche`. Ausgerollt im Supabase-Projekt «schiffe-versenken».

- Beendet eine Person das Spiel zu zweit, sieht die andere «Der Gegner hat aufgehört».
- Migration `20261229180757_verlassen`: zwei Spalten und die Funktion `spiel_verlassen`. Ausgerollt im Supabase-Projekt «schiffe-versenken».

### Behoben

- Zeilennummern am kleinen Meer stehen wieder auf der Höhe ihrer Felder.

### Geändert (Rückmeldung aus dem Handy-Test)

- Beide Meere, Flottenliste und Knöpfe passen ohne Scrollen auf ein Handy.
- Wer dran ist, steht gross und farbig oben. Das Feld, auf dem gerade geschossen wird, ist umrahmt, das andere dunkler.
- Geräusche lauter. Auf neueren iPhones sollen sie auch mit Stummschalter hörbar sein. Einschalten spielt eine Hörprobe.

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
