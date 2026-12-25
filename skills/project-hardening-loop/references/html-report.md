# Self-Contained HTML-Abschlussbericht — Spezifikation

Erzeuge aus dem Arbeitsprotokoll einen **eigenständigen, lokal direkt im Browser öffenbaren HTML-Bericht** unter `<tmpdir>/hardening-report-<timestamp>.html` (OS-Temp- oder Artifact-Verzeichnis, **nicht** in den Git-PR committen, sofern der User es nicht ausdrücklich wünscht; dann ohne offene Security-Punkte).

---

## Technische Anforderungen

- **Single-File & Offline-fähig:** Komplettes HTML, CSS und ggf. minimales Vanilla-JS in einer einzigen Datei.
- **Repo-Inhalte sind nicht vertrauenswürdig:** Pfade, Logs, Diffs und CLI-Ausgaben immer HTML-escapen (`& < > " '`), nie in Skripte, Event-Handler oder `href` einsetzen.
- **CSP ohne externe Quellen** (keine CDNs, Webfonts, Tracker), als erstes Element im `<head>`: `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'nonce-<zufall>'; base-uri 'none'; form-action 'none'">`. Das eigene Skript trägt `<script nonce="<zufall>">` (je Report neu erzeugt) und bindet Toggle, Slider und Filter per `addEventListener`, denn `onclick`-Attribute blockiert die CSP.
- **Eingebettete Belege:** Alle Vorher/Nachher-Screenshots als Data-URIs (`data:image/png;base64,...` oder `webp`) direkt eingebettet, damit der Report beim Versenden oder Archivieren nie kaputte Bildlinks hat.
- **Klares UI & Accessibility:** Saubere Typografie (System-Font-Stack), Light- & Dark-Mode (`prefers-color-scheme` + optionaler Toggle), hoher Kontrast, responsive Darstellung, druckfreundlich (`@media print`).

---

## Pflicht-Sektionen im HTML-Report

Hat eine Sektion oder ein Punkt im Projekt keinen Gegenstand (z. B. reine CLI ohne Web-UI), steht dort „nicht zutreffend“ mit Begründung.

1. **Header, PR-Link, CI-Status & KPI-Übersicht**
   - Projektname, Branch, **prominenter klickbarer Link zum erstellten Pull Request** (`<a href="https://github.com/..." target="_blank" rel="noopener noreferrer">Pull Request #... öffnen</a>`, oder bei fehlendem Remote-Zugriff die exakten Push-/PR-Befehle), **PR-CI-Status** (z. B. Matrix/CodeQL/SonarQube grün oder „keine Checks vorhanden“), Datum, Anzahl der Loop-Iterationen bis `CONVERGED`.
   - Status-Kacheln (KPI Cards) mit klaren Deltas:
     - Performance-Gewinn (z. B. Startup `-48 %`, p95 `-62 %`, Bundle `-35 %`)
     - SonarQube / Linter: `Vorher X → Nachher 0 Warnings`
     - Security & Secrets: `0 Secret-Findings`, `0 Critical/High Vulnerabilities`
     - Datenschutz: `Privacy-Audit bestanden`
     - Reviewer-Checkliste: `X / N VERIFIED`, dazu Anzahl `EXTERNAL_ACTION_REQUIRED` und `DROPPED`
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
   - Vorschlagstabelle aus dem Arbeitsprotokoll mit allen Spalten und Quellen.
   - Bereits umgesetzte Library-Wechsel klar von offenen Vorschlägen trennen, die der User entscheiden muss. Ohne Vorschläge: „Keine Wechsel empfohlen“ mit kurzer Begründung.

7. **Geprüft & bewusst verworfen (Trade-offs)**
   - Kompakte Liste verworfener Experimente/Optimierungen mit kurzer Begründung (Messwert / Trade-off), inkl. aller `DROPPED`-Punkte des Advisors.

8. **Verifizierte Reviewer-Checkliste**
   - Vollständige Verifikations-Checkliste aus dem Arbeitsprotokoll mit allen Spalten, optional filterbar nach Bereich.

9. **Offene manuelle Schritte (falls vorhanden)**
   - Klare To-do-Liste für externe Aktionen (z. B. Secret-Rotation, `SONAR_TOKEN`, GitHub-Org-Settings) mit konkreten Befehlen/Schritten.

---

## Verifikation & automatisches Öffnen im Browser

- Prüfe den generierten Report (alle Base64-Bilder nicht leer, alle Metriken eingetragen, klickbarer PR-Link oder Fallback-Befehle gesetzt, keine Platzhalter wie `TODO`/`TBD`, keine externen Asset-/CDN-URLs, Toggle, Slider und Filter funktionieren ohne CSP-Fehler in der Konsole).
- **Präsentiere den Report automatisch im Browser** (Windows: `Invoke-Item "<pfad>"` in PowerShell, `start "" "<pfad>"` in cmd/Git Bash; `open "<pfad>"` unter macOS; `xdg-open "<pfad>"` unter Linux — bzw. im integrierten Browser des Harnesses, falls lokal verfügbar; nur in reinen Headless-/SSH-Umgebungen entfällt das Öffnen) und melde der Hauptsession den absoluten Pfad.
