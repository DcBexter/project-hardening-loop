---
name: project-hardening-loop
description: >-
  Iterativer End-to-End-Optimierungs- und Hardening-Loop für bestehende Projekte
  und GitHub-Workflows: Cross-Platform-Performance, UI/UX mit Testbelegen,
  Deep-Module-Architektur, Codequalität (KISS/DRY/SOLID, sprechende Benennung),
  striktes SonarQube (0 Warnings), Secret-Scanning, Security, Datenschutz,
  automatische Release-Versionierung, belegte Vorschläge für Technologiewechsel
  (Libraries & Umsysteme), unabhängige Reviewer-Gegenprüfung bis zur Konvergenz,
  abschließender Pull Request und interaktiver Vorher/Nachher-HTML-Report.
  Verwende diesen Skill, wenn ein Repo umfassend optimiert, gehärtet, auf
  Performance/UX/Datenschutz/SonarQube geprüft oder in einem Review-Loop bis
  zur Fehlerfreiheit verbessert, als PR eingereicht und als HTML-Bericht
  dokumentiert werden soll.
metadata:
  version: "1.0.18"
---

# Project Hardening & Optimization Loop

Führe einen geschlossenen, **belegbasierten** Optimierungs-Loop über das gesamte Repository und seine GitHub-Workflows aus, bis alle Qualitäts-Gates grün sind und ein unabhängiger Reviewer **Converged** meldet.

**Oberste Priorität:**
1. **Cross-Platform-Performance** (messbar schnell und ressourcenschonend auf allen Zielsystemen)
2. **Klares UI & klare UX** (durch reale Tests und Belege auf allen unterstützten Oberflächen/Viewports nachgewiesen)
3. **Delete-First — Code-Entfernung & maximale Einfachheit (bei 100 % Funktionalitätserhalt):** Erst radikal löschen und vereinfachen (so wenig Codezeilen, Dependencies, Abstraktionen und Alibi-Tests wie möglich bei voller Klarheit), **ohne** bestehende Features, Edge Cases oder gewolltes Nutzerverhalten zu verlieren.
4. **Sicherheit, Datenschutz, Codequalität (0 Warnings) & automatisierte Pipelines**

## Grundregeln für jeden Durchlauf

- **Dünner Koordinator — Hauptsession implementiert nicht selbst (Schwarm-Pflicht):** Sobald dein Harness Subagents, Schwarm-Worker oder Agent-Teams unterstützt, agiert die **Hauptsession strikt als schlanker Orchestrator**:
  - *Alles Schwere delegieren:* Baseline-Scouts (Phase 1), **alle Code-, Performance-, UI/UX-, Security-, SonarQube- und CI-Implementierungen** (Phase 2), unabhängige Reviews (Phase 3) sowie die HTML-Report-Generierung (Phase 5) laufen in spezialisierten **Schwarm-Workern / Subagents** mit eigenem frischem Kontext — **nicht** direkt in der Hauptsession.
  - *Was in der Hauptsession bleibt:* Nur Aufgabenverteilung (disjunkte Datei-Ownership / isolierte Worktrees), Entgegennahme kompakter Kurzberichte (Metriken, Commit-Hashes, Belegpfade), finale Integration/Verifikation, Konvergenz-Entscheidung und PR-Eröffnung. **Die Hauptsession liest selbst weder Screenshots/Bilder noch `references/*.md` noch große Quellcode-Blöcke** — sie übergibt jedem Worker und Reviewer nur den **absoluten Pfad** zu *seiner* einen Referenzdatei, die dieser selbst liest, und visuelle Prüfungen bleiben vollständig im UI/UX-Worker bzw. UI/UX-Reviewer.
  - *Parallelisierung:* Read-Only-Phasen (Phase 1 & 3) immer parallel ausfächern; in Phase 2 alle Worker mit disjunkter Datei-Ownership parallel starten und nur geteilte Dateien/Seams nacheinander delegieren.
  - *Serieller Fallback:* Nur wenn der Harness überhaupt keine Subagents/Worker unterstützt, arbeitet die Hauptsession die Rollen selbst seriell ab und liest dann die Referenzdatei der jeweiligen Phase selbst.
- **Token- & Kontext-Effizienz (Model-Tiering):** Halte die Hauptsession und alle Worker-Kontexte konsequent schlank:
  - *Read-Only-Exploration sparsam, aber urteilsfähig:* Nutze für Read-Only-Scouts, Codebase-Mappings, Dateisuchen, Log-/Linter-/SonarQube-Auswertungen, Secret-Scans und Dependency-Inventare bevorzugt das **starke Modell mit niedrigem Reasoning-Effort** (z. B. Opus low) oder ein schnelles Mittelklasse-Modell (z. B. Sonnet / Flash) — **keine** winzigen Modelle (wie Haiku/Lite), wenn Projektkonventionen interpretiert werden müssen. Auch Schwarm-Worker dürfen für eigene breite Suchen kurzlebige Read-Only-Subagents in diesem Tier spawnen.
  - *Starke Modelle zwingend für Umsetzung & Review:* **Jede** Code-, Workflow- oder Doku-Änderung (Phase 2), jede Architektur-/Performance-/Security-/UX-Entscheidung und **jedes unabhängige Review** (Phase 3) laufen **zwingend auf einem starken Modell** (z. B. Opus / Pro mit vollem Reasoning) — niemals auf Haiku, Mini oder Lite.
  - *Kompakte Übergaben & Log-Umleitung:* Subagents liefern nur strukturierte Kurzberichte (Dateipfad, Zeilen, Befund, Metrik, Belegpfad — keine eingebetteten Bilder oder Roh-Diffs). Umfangreiche Build-, Test-, Benchmark- und Scanner-Outputs immer in eine Datei umleiten (`> out.log 2>&1`) und nur Exit-Code + relevante Zusammenfassung (z. B. letzte ~20 Zeilen / Fehlerzeilen) ausgeben. Lange Logs, Screenshots und volle Checklisten liegen ausschließlich auf Platte (`hardening-ledger.md` / Artifact-Ordner).
  - *Gezieltes Lesen & Batching:* Erst per Pattern-/Symbolsuche eingrenzen, nur nötige Zeilenbereiche lesen und unabhängige Tool-Calls parallel batchen.
- **Evidence-Gate:** Jede behauptete Optimierung braucht einen prüfbaren Beleg (Benchmark-Output, Profiler-Snapshot, Screenshot/DOM-Dump/CLI-Transkript, Scanner-Log, Test-Output, Diff-Verweis). Unbelegte Aussagen gelten als nicht erledigt.
- **No-Regression:** Bestehende Funktionalität bleibt erhalten. Nach jedem größeren Umbau laufen Build, Tests, Linter und relevante Benchmarks.
- **Single Source of Truth:** Konfiguration, Versionierung, Typen, Konstanten und Pipeline-Schritte haben genau eine maßgebliche Quelle.
- **Atomare, thematisch getrennte Commits (kein Mega-Commit):** Committe **während** des Loops nach jedem abgeschlossenen, getesteten Themenblock separat (z. B. ein eigener Commit für *Delete-First / Totcode*, je ein eigener Commit pro Performance-Fix, UI/UX-Anpassung, Architektur-Deepening, Security/Privacy-Fix, SonarQube-/Naming-Cleanup und CI/CD-Härtung). Niemals am Ende alle Änderungen in einen einzelnen riesigen Sammel-Commit kippen — jeder Commit muss für sich verständlich und im PR einzeln reviewbar sein.

---

## Ablauf des Loops

### Phase 1: Branch aktualisieren, Baseline & Bestandsaufnahme

1. **Auf neuesten Remote-Stand aktualisieren:** Prüfe `git status` (bei uncommitteten Änderungen zuerst mit dem User klären, nichts überschreiben). Führe `git fetch --all --prune` aus und lege den dedizierten Hardening-Branch direkt auf dem Remote-Stand an: `git switch --no-track -c perf/project-hardening origin/<default-branch>` (der lokale Default-Branch bleibt unberührt, denn er kann in einem anderen Worktree ausgecheckt sein; ohne Remote vom lokalen Default-Branch aus). Einen bereits vorhandenen Arbeitsbranch bringst du stattdessen mit `origin/<default-branch>` auf den neuesten Stand, damit Analyse und PR niemals auf veraltetem Code basieren.
2. Erfasse Projektstruktur, Tech-Stack, Zielplattformen, Build-/Test-Kommandos, GitHub-Workflows (`.github/workflows/*`), Repo-Konfigurationen und bestehende Qualitäts-Tools.
3. Erstelle eine messbare **Baseline** (vor der ersten Code-Änderung) — **parallel als Audit-Schwarm** (4 gleichzeitige Read-Only-Scouts auf dem schnellen Exploration-Tier — z. B. starkes Modell mit niedrigem Reasoning oder Sonnet/Flash; jeder liefert nur eine kompakte Befund-Tabelle zurück):
   - *Performance-Scout:* Startup, kritische Pfade, RAM/CPU, Build-/Bundle-Größe
   - *UI/UX-Scout:* Screenshots, Viewports, States, Accessibility-/Kontrast-Check, CLI-Hilfe/Fehlerausgaben
   - *Architektur- & Code-Scout:* Vollständige Modulkarte (inkl. Legacy), Shallow-Module/Seams, Naming, SonarQube-/Linter-Stand, **Technologie-Inventar** (Libraries, Frameworks, Runtime, Build-Tools, Datenbank, Cache, Queue)
   - *Security-, Privacy- & CI-Scout:* Secrets (inkl. History), Dependencies, Datenschutz, Release-/Versionierungs- und GitHub-Workflow-Stand, **Umsystem-Inventar** (Auth, Hosting, CI, Monitoring, Dritt-APIs)
4. Führe alle Scout-Ergebnisse in einem Arbeitsprotokoll zusammen (z. B. `hardening-ledger.md` im temporären Arbeits-/Artifact-Verzeichnis, **nicht** ins Repo committen), das jede Iteration, jeden Befund, jeden Fix und jeden Beleg festhält.

**Completion Criterion Phase 1:** Dedizierter Branch ist aktiv; Baseline-Werte aller vier Scouts sind dokumentiert; jede Dimension hat entweder gemessene Ausgangsdaten oder eine explizite Begründung, warum sie im Projekt nicht existiert (z. B. reine CLI ohne Web-UI).

---

### Phase 2: Tiefen-Audit & Optimierung (Schwarm-Delegation nach Priorität)

**Delegations-Pflicht:** Die Hauptsession zerlegt die offenen Befunde aus `hardening-ledger.md` in klare, disjunkte Arbeitspakete (jeweils mit fester Datei-Ownership und eigener Referenzdatei) und **übergibt die Implementierung vollständig an spezialisierte Schwarm-Worker** — jeder Worker liest seine Referenzdatei selbst, führt seine Tests/Benchmarks aus, erstellt seinen atomaren Commit und meldet nur eine kompakte Zusammenfassung zurück.

**Delete-First gilt für jeden Worker vor jedem Umbau — bei striktem Funktionalitätserhalt:** Entferne zuerst Totcode, ungenutzte Dependencies/Exports/Assets, redundante Wrapper, spekulative Abstraktionen und Alibi-Tests, ohne irgendein echtes Feature oder beobachtbares Verhalten zu beschädigen. Starte Worker mit **disjunkten Dateien** parallel (z. B. CI/GitHub-Workflows parallel zu UI/UX und Backend-Performance) und sequenziere nur Pakete, die dieselben Dateien oder geteilte Seams berühren:

1. **Performance & UI/UX (höchste Priorität)** → Referenz des Workers: [`references/performance-and-ux.md`](references/performance-and-ux.md).
   - Optimiere Engpässe messbar auf allen relevanten Systemen/Umgebungen.
   - Schärfe Informationshierarchie, Bedienbarkeit, Fehler-/Lade-/Leerzustände, Accessibility und Konsistenz.
   - Erzeuge **reale Testbelege** über alle unterstützten Viewports, Themes, Eingabemodi und Zielplattformen.
2. **Sicherheit, Datenschutz, automatische Versionierung & GitHub-Hardening** → Referenz des Workers: [`references/security-privacy-and-github.md`](references/security-privacy-and-github.md).
   - Scanne Code und Git-History nach Secrets, härte Dependencies, Code und GitHub-Workflows/Repo-Settings.
   - Prüfe und verbessere Datenschutz (Datenminimierung, keine unnötige Telemetrie, keine PII in Logs, Transparenz).
   - Stelle Versionierung auf automatische Release-Pipeline um (kein manuelles Nummern-Pflegen).
3. **Architektur (Deep Modules), Codequalität, Prinzipien & SonarQube (Zero-Warning-Gate)** → Referenz des Workers: [`references/code-quality-and-sonarqube.md`](references/code-quality-and-sonarqube.md).
   - Prüfe das **gesamte Repository** (inkl. selten geänderter Legacy-Module) priorisiert nach Impact und verwandle flache Pass-Through-Module in **tiefe Module** mit klaren Seams (Deletion-Test, Leverage, Locality).
   - Vereinheitliche **Domänen-Vokabular & API-Pfade** (ein Konzept = ein Name überall), reduziere Code auf das **einfachste, kürzeste Maß** bei voller Klarheit (KISS, DRY, SOLID, YAGNI) und behalte nur **sinnvolle Verhaltens-Tests** am Interface (kein Coverage-Theater).
   - Konfiguriere SonarQube mit strengem Quality Gate und behebe alle Issues, bis **0 Warnings / 0 Bugs / 0 Vulnerabilities / 0 Code Smells** verbleiben.
4. **Technologiewechsel bewerten & vorschlagen (Libraries & alle Umsysteme)** → Referenz des Workers: Abschnitt 5 in [`references/code-quality-and-sonarqube.md`](references/code-quality-and-sonarqube.md).
   - Prüfe das Inventar aus Phase 1 und schlage Wechsel **nur bei belegtem Problem** vor; „keine Wechsel empfohlen“ ist ein gültiges Ergebnis.
   - Setze nur kleine, testabgesicherte und leicht rückgängig zu machende Library-Wechsel selbst um. Frameworks, Runtimes und Umsysteme bleiben **Vorschläge für den User**.

**Completion Criterion Phase 2:** Alle offenen Findings der aktuellen Iteration sind behoben oder als `EXTERNAL_ACTION_REQUIRED` übergeben, die Technologie-Bewertung liegt vor (Vorschläge oder begründet „keine Wechsel empfohlen“), Build & Test-Suite sind grün, und zu jeder Änderung liegt ein prüfbarer Beleg im Arbeitsprotokoll vor.

---

### Phase 3: Unabhängiges Review (Independent-Review)

Referenz der Reviewer: [`references/reviewer-protocol.md`](references/reviewer-protocol.md).

1. Erstelle eine **Verifikations-Checkliste** mit allen behaupteten Fixes, den geänderten Dateien/Zeilen, den gemessenen Vorher/Nachher-Werten und den zugehörigen Belegen.
2. Übergib den absoluten Pfad des Reviewer-Protokolls, die Rolle (A, B oder C), diese Checkliste und die Belegpfade gleichzeitig an einen **Schwarm unabhängiger Reviewer** (frische Subagents ohne deine Fix-Historie, parallel gestartet — aufgeteilt in *Performance & UI/UX*, *Architektur, Code & SonarQube* und *Security, Privacy & CI/CD*; falls der Harness keine Subagents unterstützt, führe einen strikt getrennten, skeptischen Adversarial-Audit-Durchlauf anhand des Reviewer-Protokolls durch).
3. Der Reviewer prüft jeden einzelnen Punkt gegen den echten Zustand im Repo, verifiziert die Belege durch eigene Checks/Kommandos und sucht aktiv nach übersehenen Optimierungspotenzialen.

**Completion Criterion Phase 3:** Jeder Eintrag der Checkliste hat ein explizites Reviewer-Urteil (`VERIFIED`, `PARTIAL`, `REJECTED` oder `EXTERNAL_ACTION_REQUIRED`) plus eine Liste eventuell neu entdeckter Findings.

---

### Phase 4: Konvergenz-Gate (Loop-Entscheidung)

Prüfe das Reviewer-Ergebnis:

- **Weiter optimieren (zurück zu Phase 2)**, wenn weniger als 6 Iterationen gelaufen sind und mindestens eines zutrifft:
  - Ein Checklistenpunkt ist `REJECTED` oder `PARTIAL`.
  - Ein Gate ist aus lokal behebbarem Grund nicht erfüllt (Warnings > 0, Secret-Findings > 0, fehlender UI/UX- oder Performance-Beleg, fehlgeschlagener Test).
  - Der Reviewer meldet neue substantielle Findings (Performance, UX, Security, Privacy, Wartbarkeit, Pipeline).
- **`CONVERGED` (weiter zu Phase 5)**, wenn **alle** Bedingungen gleichzeitig erfüllt sind:
  1. Alle harten Gates sind nach dem allerletzten Edit grün bestätigt (Tests, Build, 0 SonarQube-/Linter-Warnings, 0 Secret-Findings, 0 kritische/hohe Vulnerabilities).
  2. Performance- und UI/UX-Verbesserungen sind mit Vorher/Nachher-Belegen verifiziert.
  3. Jeder Checklistenpunkt hat vom unabhängigen Reviewer das Urteil `VERIFIED` oder `EXTERNAL_ACTION_REQUIRED`.
  4. Der unabhängige Reviewer meldet **0 verbleibende substantielle Findings** (`STATUS: CONVERGED`).
- **`NICHT KONVERGIERT` (Iterationslimit, weiter zu Phase 5)**, wenn nach **6 vollständigen Iterationen** (je Phase 2–4) noch lokal behebbare Punkte offen sind:
  1. Lass alle nicht verifizierten Änderungen (`REJECTED`/`PARTIAL`) zurücknehmen und bestätige den Stand erneut: Build und Tests grün, 0 Secrets im Arbeitsbaum, kein Gate schlechter als die Baseline. Ist das nicht erreichbar, eröffne keinen PR, sondern kläre das Vorgehen mit dem User.
  2. Halte jedes noch rote Gate mit Restzahl und jeden offenen Punkt als konkrete Follow-up-Aufgabe fest.

*Externe Punkte blockieren nicht:* `EXTERNAL_ACTION_REQUIRED` vergibt nur der Reviewer, und nur wenn alles lokal Machbare erledigt ist und der Rest nachweislich einen Zugang oder eine Entscheidung braucht, die nur der User oder ein Dritter hat (z. B. fehlendes `SONAR_TOKEN`, Secret-Rotation); sonst lautet das Urteil `PARTIAL`. Jeder solche Punkt steht unter **Offene manuelle Schritte**. Ein Gate, das allein seinetwegen rot ist, hält den Loop nicht auf, wird aber als offen berichtet, nie als grün.

*Technologie-Vorschläge blockieren nicht:* Ein belegter, noch nicht umgesetzter Wechselvorschlag ist kein offenes Finding. Er hebt aber auch kein hartes Gate auf.

*Anti-Churn-Regel:* Wenn nach einer Iteration nur noch rein geschmackliche Stilfragen ohne messbaren Nutzen übrig sind, markiert der Reviewer diese als `NON-BLOCKING` und setzt `STATUS: CONVERGED`, statt den Loop künstlich fortzusetzen.

---

### Phase 5: Pull Request & HTML-Abschlussbericht erstellen

Erst wenn Phase 4 mit `CONVERGED` oder `NICHT KONVERGIERT` geendet hat (Reihenfolge einhalten, damit der HTML-Report den echten klickbaren PR-Link enthält). Bei `NICHT KONVERGIERT` beginnt der PR-Titel mit `[NICHT KONVERGIERT]`, und PR-Body, HTML-Report und Abschlussbericht nennen diesen Status samt Restpunkten ganz oben:

1. **Sauberer Arbeitsbaum & Ressourcen-Cleanup:** Stelle sicher, dass keine temporären Dateien, Logs oder lokale Artefakte (wie `hardening-ledger.md` oder `hardening-report*.html`) im Git-Diff liegen. Bewahre Arbeitsprotokoll, Screenshots und Mess-Belege außerhalb des Repos auf, bis der HTML-Report fertig ist. Räume große temporäre Build-/Benchmark-Dateien (z. B. extra `target/`-Kopien in `%TEMP%`/Worktrees) auf und stoppe temporär gestartete lokale Container (z. B. lokales SonarQube in Docker), damit weder Festplatte noch RAM dauerhaft blockiert bleiben.
2. **Commit-Hygiene, Doku-Abgleich & Changelog prüfen (Commit-für-Commit reviewbar):** Prüfe `git log origin/<default-branch>..HEAD --stat`. Jeder Commit deckt genau ein klares Thema ab (Conventional Commits, z. B. `refactor: remove dead ...`, `perf: ...`, `feat(ux): ...`, `fix(security): ...`, `ci: ...`), ist für sich nachvollziehbar und **nicht** zu einem riesigen Sammel-Commit zusammengefasst. Gleiche `README.md`, `CONTRIBUTING.md`, `--help`-Texte und Doku gegen alle entfernten oder umbenannten Features, Flags und Domänenbegriffe ab (kein Doku-Drift). Falls das Projekt eine `CHANGELOG.md` pflegt (und sie nicht erst durch die Release-Pipeline generiert wird), aktualisiere den `Unreleased`-Abschnitt sauber und lesbar. Falls noch uncommittete Änderungen oder gemischte Arbeitsstände liegen, sauber nach Themen in getrennte Commits aufteilen.
3. **Push & PR-Erstellung:** Pushe den Branch zum Remote und erstelle einen Pull Request gegen den Default-Branch (z. B. via `gh pr create` oder GitHub-Tool). Notiere die erstellte **PR-URL** und **PR-Nummer**.
   - Der PR-Body enthält die vollständige Übersicht aus dem Abschlussbericht — inkl. einer kurzen **Commit-Übersicht** (welcher Commit welche Änderung enthält, damit man den PR sauber Commit für Commit durchgehen kann), Vorher/Nachher-Belegen für Performance & UI/UX, 0-Warning-Nachweis, Security-/Privacy-Ergebnissen, **Empfohlenen Technologiewechseln**, **Geprüft & bewusst verworfen (Trade-offs)**, verifizierter Reviewer-Checkliste und ggf. offenen manuellen Schritten.
4. **PR-CI-Checks abwarten & grün bestätigen:** Prüfe die ausgelösten GitHub-Actions-Checks auf dem PR (z. B. `gh pr checks --watch`, Linux/Windows/macOS-Matrix, CodeQL, SonarQube). Falls ein Check nur in der CI-Umgebung fehlschlägt, lass die Ursache als eigenen atomaren Commit beheben, bestätige die harten Gates erneut, pushe nach und bestätige grüne PR-Checks. Rot bleiben darf nur ein Check, dessen einzige Ursache ein `EXTERNAL_ACTION_REQUIRED`-Punkt oder bei `NICHT KONVERGIERT` ein festgehaltenes Rest-Gate ist; nenne ihn mit Ursache unter **Offene manuelle Schritte & Follow-ups**.
5. **Fallback bei fehlendem Remote-Zugriff:** Falls Push oder PR-Erstellung technisch blockiert sind (fehlende Auth/Rechte/kein Remote), lass alle Commits sauber auf dem lokalen Branch liegen, gib den fertigen PR-Titel, den PR-Body sowie die exakten Befehle (`git push -u origin <branch>` und `gh pr create ...`) aus und markiere die PR-Erstellung im Abschlussbericht unter **Offene manuelle Schritte**.
6. **HTML-Abschlussbericht generieren & automatisch im Browser öffnen** → Referenz des Report-Workers: [`references/html-report.md`](references/html-report.md). Übergib ihm zusätzlich Arbeitsprotokoll, Belegpfade, PR-Link, CI-Status und Loop-Ergebnis.
   - Erstelle den eigenständigen, offline-fähigen Single-File-HTML-Report (z. B. `<tmpdir>/hardening-report-<timestamp>.html`, **nicht** in den PR committen) mit prominentem, **klickbarem Link zum erstellten Pull Request**, PR-CI-Status, allen Vorher→Nachher-Verbesserungen, **Empfohlenen Technologiewechseln**, **Geprüft & bewusst verworfen**, eingebetteten Screenshots, Benchmark-Vergleichen, SonarQube-/Security-/Privacy-Nachweisen und der verifizierten Reviewer-Checkliste.
   - **Automatisch präsentieren:** Öffne den generierten HTML-Report zum Abschluss automatisch im Browser des Users (`start "" "<pfad>"` unter Windows, `open "<pfad>"` unter macOS, `xdg-open "<pfad>"` unter Linux; nur in reinen Headless-/SSH-Umgebungen stattdessen den Pfad klar ausgeben).

**Completion Criterion Phase 5:** Pull Request existiert mit URL, grünen CI-Checks (Ausnahmen nur nach Schritt 4) und vollständigem Bericht (oder lokaler Branch + fertige PR-Beschreibung + exakter Befehl bei fehlendem Remote-Zugriff); Doku ist synchron; self-contained HTML-Report enthält den klickbaren PR-Link, ist geprüft (alle Screenshots/Metriken eingebettet, keine Platzhalter) und wurde automatisch im Browser geöffnet.

---

## Abschlussbericht (Pflichtformat)

Gib am Ende genau diese strukturierte Übersicht aus. Dieselbe Gliederung ist die PR-Beschreibung, dort ohne PR-Link und ohne lokale Pfade, denn beide sind beim Anlegen des PR unbekannt oder nur für den User nützlich:

1. **Pull Request, HTML-Report & Executive Summary**
   - Link zum erstellten PR (inkl. Branch-Name) und Pfad zum generierten HTML-Report
   - Ergebnis: `CONVERGED` oder `NICHT KONVERGIERT`, mit Anzahl der Loop-Iterationen
   - Wichtigste messbare Gewinne (Performance Vorher/Nachher, UI/UX-Verbesserungen, Warning-/Issue-Abbau)
2. **Behobene Probleme & Optimierungen (nach Kategorie)**
   - Performance (inkl. System-/Plattform-Matrix & Messwerte)
   - UI & UX (inkl. geprüfter Oberflächen/Viewports/States & Belege)
   - Codequalität, Benennung, Prinzipien & SonarQube (0-Warning-Nachweis)
   - Sicherheit, Secrets & Datenschutz
   - Automatische Versionierung & GitHub-Workflow-/Repo-Hardening
3. **Empfohlene Technologiewechsel (Libraries & Umsysteme)**
   - Tabelle: `Ist → Vorschlag | Belegtes Problem | Nutzen | Aufwand | Risiko | Migrationsweg | Empfehlung (jetzt / später / behalten)` — oder „Keine Wechsel empfohlen“ mit kurzer Begründung.
4. **Geprüft & bewusst verworfen (Trade-offs)**
   - Kurzliste getesteter Optimierungen/Ideen, die bewusst nicht übernommen wurden (z. B. wegen Bauzeit, Komplexität oder fehlendem Messgewinn), damit spätere Läufe keine Sackgassen wiederholen.
5. **Verifizierte Reviewer-Checkliste**
   - Tabelle: `ID | Maßnahme | Bereich | Beleg | Reviewer-Urteil`
6. **Offene manuelle Schritte & Follow-ups (falls vorhanden)**
   - *Extern:* alle `EXTERNAL_ACTION_REQUIRED`-Punkte, also nur Dinge, die technisch außerhalb des lokalen Zugriffs liegen oder eine Entscheidung des Users brauchen (z. B. GitHub-Org-Settings ohne Token-Berechtigung, Secret-Rotation beim externen Provider, SonarQube-Server-Token hinterlegen), jeweils mit exakter Anleitung.
   - *Follow-ups:* nur bei `NICHT KONVERGIERT`, die in Phase 4 festgehaltenen Rest-Gates und offenen Punkte.
