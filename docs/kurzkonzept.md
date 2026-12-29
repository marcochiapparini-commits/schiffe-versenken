# Kurzkonzept

## Problem und Zielgruppe

Zwei Personen wollen spontan «Schiffe versenken» spielen, jede auf dem eigenen Handy, am selben Ort oder auf Distanz. Ohne Installation, ohne Konto, in unter einer Minute startklar. Wer allein ist, spielt gegen den Computer.

## Die eine Kernfunktion

Eine Partie von Anfang bis Ende spielen:

- **Zu zweit:** Eine Person erstellt ein Spiel und schickt Link oder Code, die andere tritt auf ihrem Handy bei.
- **Gegen den Computer:** Sofort starten, auch ohne Verbindung zum Server.

Regeln: 10 × 10 Felder, fünf Schiffe (5, 4, 3, 3, 2), Aufstellung von Hand oder per Zufall. Schiffe dürfen sich nicht berühren, auch nicht über Eck. Nach einem Treffer darf man nochmals schiessen. Wer zuerst alle Schiffe versenkt, gewinnt.

Darstellung: fotorealistische Bilder von Meer, Schiffen, Treffern und Wasserfontänen. Eigene Geräusche für «daneben», «getroffen» und «versenkt», mit Ton-aus-Schalter.

Fairness: Der Server prüft Aufstellung und Schüsse. Die Lage der gegnerischen Schiffe wird während der Partie nie übertragen. Nach dem Neuladen geht die Partie am selben Ort weiter.

## Bewusst nicht dabei

Konten, Namen, Chat, Rangliste, Statistik, Zufallsgegner, Musik, verschiedene Schwierigkeitsgrade, Zahlungen.

Ausnahme zur Stufe: Multiplayer löst sonst Stufe L aus. Hier bleibt es bei S, weil nur zwei Personen mit Spielcode spielen und keine Angaben zur Person erfasst werden. Statt eines Kontos hat jedes Handy ein zufälliges, geheimes Token je Spiel. Sobald etwas aus der Liste «nicht dabei» dazukommen soll, zuerst neu einstufen.

## Dienste und Kostenlimit

- **Supabase:** Spielstand und Übertragung zwischen den Handys. Partien sind 24 Stunden nach Beginn der letzten Runde nicht mehr abrufbar und werden beim nächsten neu erstellten Spiel gelöscht.
- **Netlify:** Veröffentlichung.
- **ElevenLabs:** einmalige Erzeugung der Bilder und Geräusche. Zur Laufzeit wird der Dienst nicht gebraucht. Vor der Veröffentlichung die Nutzungsrechte nach dem aktiven Abo prüfen.

Kostenlimit pro Monat: 10 USD für Supabase, Netlify ohne Zusatzkosten. Einmalig höchstens 4'000 ElevenLabs-Credits.

## Entscheid nach dem Test

- **Weitermachen:** Mindestens vier von fünf Paaren spielen ohne Hilfe eine Partie zu Ende, und mindestens drei wollen eine zweite.
- **Hochstufen:** Der Wunsch nach Konten, Rangliste oder Chat kommt mehrfach von sich aus.
- **Aufhören:** Paare brechen ab, obwohl die Technik funktioniert.
