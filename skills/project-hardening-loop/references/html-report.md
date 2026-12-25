# Self-Contained HTML-Abschlussbericht — Spezifikation

Am Ende des Loops (nach `CONVERGED` oder `NICHT KONVERGIERT`) erzeugt der Agent einen **eigenständigen, lokal direkt im Browser öffenbaren HTML-Bericht** (z. B. `hardening-report.html` im temporären Arbeits-/Artifact-Verzeichnis — **nicht** versehentlich in den Git-PR committen, sofern der User es nicht ausdrücklich wünscht).

---

## Technische Anforderungen

- **Single-File & Offline-fähig:** Komplettes HTML, CSS und ggf. minimales Vanilla-JS in einer einzigen Datei.
- **Privacy by Design:** Keine externen CDNs, keine nachgeladenen Webfonts, keine Tracking-Skripte.
- **Eingebettete Belege:** Alle Vorher/Nachher-Screenshots als Data-URIs (`data:image/png;base64,...` oder `webp`) direkt eingebettet, damit der Report beim Versenden oder Archivieren nie kaputte Bildlinks hat.
- **Klares UI & Accessibility:** Saubere Typografie (System-Font-Stack), Light- & Dark-Mode (`prefers-color-scheme` + optionaler Toggle), hoher Kontrast, responsive Darstellung, druckfreundlich (`@media print`).

---

## Pflicht-Sektionen im HTML-Report

1. **Header, PR-Link, CI-Status & KPI-Übersicht**
   - Projektname, Branch, **prominenter klickbarer Link zum erstellten Pull Request** (`<a href="https://github.com/..." target="_blank" rel="noopener noreferrer">Pull Request #... öffnen</a>`, oder bei fehlendem Remote-Zugriff die exakten Push-/PR-Befehle), **PR-CI-Status** (z. B. Matrix/CodeQL/SonarQube grün), Datum, Ergebnis (`CONVERGED` oder deutlich hervorgehoben `NICHT KONVERGIERT` mit Restpunkten) und Anzahl der Loop-Iterationen.
   - Status-Kacheln (KPI Cards) mit klaren Deltas:
     - Performance-Gewinn (z. B. Startup `-48 %`, p95 `-62 %`, Bundle `-35 %`)
     - SonarQube / Linter: `Vorher X → Nachher 0 Warnings`
     - Security & Secrets: `0 Secret-Findings`, `0 Critical/High Vulnerabilities`
     - Datenschutz: `Privacy-Audit bestanden`
     - Reviewer-Checkliste: `X / N VERIFIED`, dazu Anzahl `EXTERNAL_ACTION_REQUIRED` und offene Punkte
     - Ein nicht grünes Gate zeigt seinen echten Restwert und den Grund

2. **Performance: Vorher → Nachher (alle getesteten Systeme)**
   - Vergleichstabelle mit Umgebung (OS, Architektur, Runtime), Kommando, Baseline, Ergebnis, Delta (`%` und absolut).
   - Visuelle Balken-/Delta-Darstellung (reines CSS/SVG, ohne externe Chart-Library) für die wichtigsten Kennzahlen (Startup, Latenz, Peak-RAM, Bundle-/Binary-Größe, Build-Zeit).

3. **UI & UX: Vorher → Nachher mit Screenshots & Testbelegen**
   - Nebeneinander-Vergleich (**Vorher | Nachher**) oder interaktiver Vergleichs-Slider für jede getestete Ansicht:
     - Desktop / Tablet / Mobile Viewports
     - Light & Dark Mode
     - Loading-, Empty- und Error-States
   - Bei CLI-Tools: formatierte Vorher/Nachher-Terminal-Blöcke (`--help`, Standard-Output, Fehlerausgabe, Exit-Codes).
   - Protokoll der durchgeführten User-Journeys, Tastaturnavigation, Accessibility-Checks und `0 Console-Errors`-Nachweis.

4. **Architektur (Deep Modules), Codequalität & SonarQube (0-Warning-Nachweis)**
   - **Deepening-Karten (Vorher → Nachher)** für jede wesentliche Architektur-Verbesserung:
     - Beteiligte Dateien/Module, identifizierte Reibung (Shallow Module / leckender Seam / fehlende Locality), Lösung (Deep Module + Seam-Platzierung), Nutzen (Leverage, Locality, Test-Verbesserung) und ein **Side-by-Side Vorher/Nachher-Diagramm** (reines SVG/CSS, offline-fähig).
   - SonarQube- & Linter-Bilanz: behobene Bugs, Vulnerabilities, Security Hotspots, Code Smells, Komplexitäts-Reduktionen und Duplication-Werte (Vorher → Nachher bis `0 Warnings`).
   - Beispiele der wichtigsten Refactorings (Naming, KISS/DRY/SOLID) mit Dateipfaden.

5. **Sicherheit, Datenschutz, Auto-Versionierung & GitHub-Hardening**
   - Secret-Scan-Ergebnis (Working Tree + Git-History).
   - Dependency- & SAST-Audit-Ergebnis.
   - Datenschutz-Matrix (Telemetrie, externe Netzwerkverbindungen, PII in Logs, lokale Speicherung, Transparenz).
   - Zusammenfassung der automatischen Release-Pipeline, GitHub-Workflow-Härtung (SHA-Pinning, `permissions`, Repo-Settings) **sowie verpflichtender Befund zur CI/CD-Pipeline-Performance** (Laufzeit-Optimierungen durch Caching/Parallelisierung/Trigger Vorher→Nachher **oder** expliziter Nachweis, dass die Pipeline bereits optimal aufgestellt ist).

6. **Empfohlene Technologiewechsel (Libraries & Umsysteme)**
   - Tabelle: `Ist → Vorschlag | Belegtes Problem (mit Quelle) | Nutzen | Aufwand | Risiko | Migrationsweg | Empfehlung (jetzt / später / behalten)`.
   - Bereits umgesetzte Library-Wechsel klar von offenen Vorschlägen trennen, die der User entscheiden muss. Ohne Vorschläge: „Keine Wechsel empfohlen“ mit kurzer Begründung.

7. **Geprüft & bewusst verworfen (Trade-offs)**
   - Kompakte Liste verworfener Experimente/Optimierungen mit kurzer Begründung (Messwert / Trade-off), damit weder Mensch noch künftige Agent-Läufe dieselben Sackgassen erneut testen.

8. **Verifizierte Reviewer-Checkliste**
   - Vollständige Tabelle aller Maßnahmen (`ID | Bereich | Maßnahme | Geänderte Dateien | Beleg | Reviewer-Status | Notiz`), optional filterbar nach Bereich (Performance, UI/UX, Code/Sonar, Security, Privacy, Release/CI, Technologie).

9. **Offene manuelle Schritte & Follow-ups (falls vorhanden)**
   - Follow-ups aus `NICHT KONVERGIERT` (Rest-Gates, offene Punkte) getrennt von externen Aktionen aufführen.
   - Klare To-do-Liste für externe Aktionen (z. B. Secret-Rotation, `SONAR_TOKEN`, GitHub-Org-Settings) mit konkreten Befehlen/Schritten.

---

## Verifikation & automatisches Öffnen im Browser

- Prüfe den generierten Report (alle Base64-Bilder nicht leer, klickbarer PR-Link gesetzt, keine Platzhalter wie `TODO`/`TBD`, keine externen Asset-/CDN-URLs).
- Speichere die Datei im OS-Temp- oder Artifact-Verzeichnis (z. B. `<tmpdir>/hardening-report-<timestamp>.html`), damit sie nicht im Repo landet.
- **Präsentiere den Report automatisch im Browser** (`start "" "<pfad>"` unter Windows, `open "<pfad>"` unter macOS, `xdg-open "<pfad>"` unter Linux — bzw. im integrierten Browser des Harnesses, falls lokal verfügbar) und gib den absoluten Pfad zusätzlich im Abschlussbericht an.
