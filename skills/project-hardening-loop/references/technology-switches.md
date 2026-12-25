# Technologiewechsel bewerten & vorschlagen (Libraries & Umsysteme)

Prüfe nicht nur, ob eine Technologie *genutzt* wird, sondern auch, ob sie noch die richtige Wahl ist.

**Umfang:** Libraries, Frameworks, Runtime/Sprachversion und Build-Tools sowie **alle Umsysteme**: Datenbank, Cache, Queue, Suche, Auth, Hosting, CI, Monitoring und Dritt-APIs. Was nicht aus dem Repo hervorgeht (z. B. Betriebskosten, Verträge, Lastdaten), als offene Frage nennen statt schätzen.

## Hürde: nur bei belegtem Problem
Ein Vorschlag braucht mindestens einen dieser Belege:
- nicht mehr gepflegt, End-of-Life oder vom Anbieter abgekündigt
- Sicherheitslücke ohne verfügbaren Fix
- gemessener Engpass, der nachweislich an der Technologie liegt
- Lizenz-, Datenschutz- oder Kostenproblem
- doppelte Funktion (zwei Technologien für denselben Zweck)
- fehlende Unterstützung für eine Zielplattform

„Moderner“, „beliebter“ oder persönliche Vorliebe zählen **nicht**. Prüfe Wartungsstand, EOL-Daten, Advisories und Lizenzen von Ist-Technologie **und** Alternative an aktuellen Primärquellen (Registry, Hersteller-Doku, Release-Notes) statt aus dem Modellwissen, mit Link und Abrufdatum.

## Reihenfolge der Alternativen
1. Ersatzlos streichen
2. Standardbibliothek oder Plattform-Funktion
3. Bereits im Projekt vorhandene Technologie
4. Update oder andere Konfiguration der bestehenden Technologie
5. Erst zuletzt: neue Technologie

## Selbst umsetzen oder nur vorschlagen
- **Selbst umsetzen** nur, wenn **alles** zutrifft: einzelne Library (kein Framework), Verhalten durch Tests am Interface abgesichert, keine Änderung an gespeicherten Daten oder öffentlichen APIs, in einem atomaren Commit rückgängig zu machen.
- **Nur vorschlagen:** Frameworks, Runtimes, Build-Systeme, **jedes Umsystem** und alles, was Daten migriert, Kosten verursacht oder den Betrieb ändert. Der User entscheidet; die Umsetzung erfolgt danach als eigener Auftrag mit eigenem PR.
- **Harte Gates bleiben hart:** Lässt sich eine kritische/hohe Sicherheitslücke nur durch einen zustimmungspflichtigen Wechsel beheben, so weit wie möglich mitigieren und im Kurzbericht mit Nachweis als `EXTERNAL_ACTION_REQUIRED` vorschlagen.

## Format je Vorschlag
`Ist → Vorschlag | Belegtes Problem | Nutzen | Aufwand | Risiko | Migrationsweg (inkl. Rückweg) | Empfehlung (jetzt / später / behalten)`

Nach Nutzen im Verhältnis zu Aufwand und Risiko sortieren. „Behalten“ steht für ein belegtes Problem, bei dem sich der Wechsel trotzdem nicht lohnt. Ohne belegtes Problem lautet das Ergebnis „Keine Wechsel empfohlen“ — keine Vorschläge erfinden, um den Abschnitt zu füllen.
