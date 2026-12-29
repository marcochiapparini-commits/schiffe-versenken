# Leitfaden

Auszug aus dem Masterkonzept App-Entwicklung 2.0, auf den sich die Prompts beziehen. Bei Widersprüchen gilt das Masterkonzept.

## Kapitel 00: Stufe S, M oder L

| | S: Experiment | M: MVP | L: Plattform |
| --- | --- | --- | --- |
| Zweck | Idee ausprobieren | Kernnutzen für echte Nutzer | Community, Multiplayer oder Abo |
| Personendaten | Keine | Konto und Profil | Auch Nachrichten, Kontakte, Abodaten |
| Phasen | 0, 4, 8 | 0 bis 8, schlank | 0 bis 8, vollständig |
| Pflichtdokumente | 2 | 8 | 16 |
| Versionen | 0.1 und 0.2 | 0.0 bis 0.3, danach nur Benötigtes, 0.9 und 1.0 | 0.0 bis 1.0 |

- Im Zweifel die kleinere Stufe wählen und bei Bedarf hochstufen.
- Hochstufen, bevor die auslösende Funktion gebaut wird, und zuerst die fehlenden Dokumente ergänzen.
- Auch auf Stufe S gelten: keine geheimen Schlüssel im Code, Versionsverwaltung mit GitHub, Kostenlimit für KI-Dienste, geklärte Medienrechte.

## Kapitel 01: Phasen und Freigaben

| Phase | Ergebnis | Freigabe, wenn |
| --- | --- | --- |
| 0 Einstufung | Stufe, bei S das Kurzkonzept | Stufe und Kernfunktion stehen fest |
| 1 Produkt und Funktionen | Vision, Zielgruppe, Geschäftsmodell, Funktionskatalog | Nutzen verständlich, Zielgruppe klar, wichtigste Risiken benannt |
| 2 Klick-Prototyp und Nutzertest | Klickbarer Kernablauf, getestet mit 5 Personen | Kernnutzen bestätigt oder Konzept angepasst |
| 3 Plattform und Architektur | Gerätematrix, Technologie, Module, Datenmodell, Sicherheit | Teure Entscheidungen begründet und dokumentiert |
| 4 Fundament und Kernnutzen | Lauffähiger Kernablauf von der Oberfläche bis zur Datenbank | Kernablauf funktioniert auf echten Geräten |
| 5 Gestaltung, Medien und Dienste | Navigation, Designsystem, Medienkonzept, Integrationsplan | Oberfläche einheitlich, Kosten und Rechte geprüft |
| 6 Ausbau in Paketen | Kleine, überprüfbare Funktionspakete | Akzeptanzkriterien je Paket erfüllt |
| 7 Qualität und Veröffentlichung | Tests, Beta, Hosting, Stores, Produktivbetrieb | Prüfliste in Kapitel 12 erledigt |
| 8 Betrieb und Weiterentwicklung | Messung, Wartung, neue Versionen | Nächster Schritt entschieden |

## Kapitel 11: Nutzertest und Versionen

**Nutzertest vor Version 0.1:** Fünf Personen aus der Zielgruppe, nicht nur Freunde und Familie. Jeder eine Aufgabe geben und zuschauen, ohne zu helfen. Richtwert für «weiter»: Mindestens vier von fünf schaffen den Kernablauf ohne Hilfe, und mindestens drei nennen von sich aus einen konkreten Nutzen. Auf Stufe S ist die Version 0.2 selbst der Test.

| Version | Schwerpunkt | Stufe |
| --- | --- | --- |
| 0.0 | Klick-Prototyp, getestet mit 5 Personen | M, L |
| 0.1 | Technisches Fundament aus dem Vorlagen-Repo | S, M, L |
| 0.2 | Kernnutzen als «vertical slice» | S, M, L |
| 0.3 | Navigation, Designsystem, responsive Oberfläche | M, L |
| 0.4 | Benutzerverwaltung, Profile, Synchronisation | M bei Bedarf, L |
| 0.5 | Suche, Favoriten, Statistik, Einstellungen | M bei Bedarf, L |
| 0.6 | Medien, weitere KI-Funktionen und E-Mail | M bei Bedarf, L |
| 0.7 | Community, Multiplayer und Ranglisten | L |
| 0.8 | Administration, Moderation und Support | M bei Bedarf, L |
| 0.9 | Beta mit ausgewählten Testpersonen | M, L |
| 1.0 | Stabile Veröffentlichung | M, L |

Ist Multiplayer, Login oder KI für den Kernnutzen notwendig, gehört es in Version 0.2.

## Kapitel 12: Prüfung und Veröffentlichung

**Testbereiche:** Funktion und UX, Geräte und Browser, Authentifizierung, Datenbank und Rechte, Multiplayer, Netz und Leistung, Barrierefreiheit, Mehrsprachigkeit, KI, Einwilligung, Zahlung, Wiederherstellung. Vorlage mit Einzelheiten: `docs/vorlagen/test-plan.md`.

**Veröffentlichungsliste:**

- [ ] Domain, HTTPS, Hosting und Weiterleitungen geprüft
- [ ] Store-Metadaten, Datenschutztexte und Supportkontakt vorhanden
- [ ] Altersfreigabe in beiden Stores beantwortet
- [ ] Einwilligung und Kontolöschung getestet
- [ ] Budgetgrenzen und Kostenwarnungen aktiv
- [ ] Monitoring, Backup und Rollback geprüft
- [ ] Lasttest durchgeführt (Stufe L)
- [ ] Web-App: Manifest und Cache-Updates getestet
- [ ] Freigabe erteilt

## Kapitel 15: Pflichtdokumente

`npm run einrichten` legt sie aus `docs/vorlagen/` an, `npm run check:projekt` prüft sie bei jeder Änderung: Alle Pflichtdokumente müssen vorhanden sein, und nach Abschluss der zuständigen Phase darf keine Stelle mit `[AUSFÜLLEN` übrig sein. Trifft ein Punkt nicht zu, genügt «nicht vorgesehen».

| Dokument | S | M | L | Phase |
| --- | --- | --- | --- | --- |
| kurzkonzept | Pflicht | | | 0 |
| changelog | Pflicht | Pflicht | Pflicht | laufend |
| product-vision | | Pflicht | Pflicht | 1 |
| feature-masterplan | | Pflicht | Pflicht | 1 |
| technical-architecture | | Pflicht | Pflicht | 3 |
| security-privacy | | Pflicht | Pflicht | 3 |
| architecture-decisions | | Pflicht | Pflicht | 3 |
| test-plan | | Pflicht | Pflicht | 4 |
| navigation-ux | | Pflicht | Pflicht | 5 |
| database-design, integration-plan, deployment-plan, cost-model | | in technical-architecture | Pflicht | 3, integration-plan 5 |
| roadmap | | in feature-masterplan | Pflicht | 3 |
| design-system, media-bible | | in navigation-ux | Pflicht | 5 |
| development-rules | `CLAUDE.md` | `CLAUDE.md` | Pflicht | 3 |
