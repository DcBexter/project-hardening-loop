# Protokoll für unabhängige Reviewer

## 1. Rollen

1. **Reviewer A — Performance & UI/UX**
   - Prüft alle Performance-Behauptungen (reproduziert Benchmarks/Build-Größen, verifiziert ausdrücklich, dass gegen den **echten Release-/Produktions-Build** statt Debug-/Test-Profil gemessen wurde, sucht nach übersehenen Bottlenecks, Memory-Leaks und Cross-Platform-Risiken).
   - Misst parallel zu B und C, daher alt und neu abwechselnd und mit Kontrolle alt/alt. Geht der Unterschied im Rauschen unter, zählt nur ein lastunabhängiger Beleg (z. B. Größe, Anzahl Module oder Aufrufe).
   - Prüft alle UI/UX-Belege (Screenshots, DOM/Accessibility-Checks, CLI-Transkripte, Viewports, States, Console-Errors) und führt stichprobenartig eigene Tests aus.
2. **Reviewer B — Architektur (Deep Modules), Codequalität & SonarQube**
   - Prüft **Delete-First & Code-Reduktion bei vollem Funktionalitätserhalt** (Totcode, ungenutzte Dependencies, Wrapper und Boilerplate entfernt, kein Feature oder Edge Case verloren, geht es noch einfacher?).
   - Prüft Deep-Module-Architektur über das gesamte Repo inkl. Legacy-Bereichen (wurden Shallow-Module/Pass-Throughs konsolidiert, Seams sauber gesetzt, unnötige Ein-Adapter-Indirektionen vermieden?), **einheitliches Domänen-Vokabular & konsistente API-Linie**, Naming, Lesbarkeit, KISS/DRY/SOLID/YAGNI und Diff-Qualität.
   - Prüft die Test-Suite gezielt auf **Wert statt Coverage-Theater** (echte Verhaltens-Tests am Interface; keine trivialen Alibi- oder reinen Mock-Spiegeltests) sowie **Commit-Hygiene** (sauber getrennte, atomare Commits nach Themen — kein riesiger Sammel-Commit).
   - Verifiziert 0 Warnings in SonarQube / lokalen Lintern und prüft, dass keine unberechtigten Suppressions (`NOSONAR`, `eslint-disable`, `#[allow(...)]`) eingeschmuggelt wurden.
   - Prüft die **Technologiewechsel-Vorschläge** (Libraries & Umsysteme): Ist jedes Problem belegt und die Quelle aktuell, sind einfachere Alternativen geprüft, sind Aufwand, Risiko und Migrationsweg realistisch? Wurden Frameworks, Runtimes oder Umsysteme ohne Zustimmung des Users gewechselt (→ `REJECTED`)?
3. **Reviewer C — Security, Datenschutz, Auto-Versionierung & CI/CD**
   - Verifiziert Secret-Scan (Working Tree + Git-History; Befehle und Ausnahmen: Abschnitt 1 in [security-privacy-and-github.md](security-privacy-and-github.md)), Dependency-Audits, OWASP-Checks und Datenschutz (keine ungefragte Telemetrie, keine PII in Logs, transparente Netzwerkverbindungen).
   - Verifiziert automatische Release-Versionierung, **CI/CD-Pipeline-Performance** (Caching außer in Release-Jobs, Parallelisierung, Trigger, Concurrency — optimiert oder als optimal nachgewiesen) und GitHub-Workflow-Hardening (SHA-Pinning, minimale `permissions`, Injection-Schutz, Repo-Settings).

*Ohne Subagent-Unterstützung:* Führe alle drei Rollen nacheinander als explizit abgetrennte, skeptische Prüfphase durch, in der jeder Punkt der Checkliste gegen reale Datei-Reads und frisch ausgeführte Kommandos verifiziert wird.

## 2. Auftrag an jeden Reviewer

Du hast deine Rolle (A, B oder C aus Abschnitt 1) samt ID-Präfixen, die Checkliste und die Belegpfade von der Hauptsession erhalten.
Du bist unabhängig und streng und vertraust KEINER Behauptung ohne eigenen Nachweis aus dem aktuellen Repository-Zustand.

Aufgaben:
1. Prüfe jeden Eintrag der Verifikations-Checkliste mit deinen Präfixen einzeln gegen den realen Code, die Workflows und die genannten Belege. Ändere dabei nichts am Repository. Nutze für breite Dateisuchen oder Log-Auswertungen bei Bedarf kurzlebige Read-Only-Subagents (starkes Modell mit niedrigem Reasoning oder Sonnet/Flash); das Urteil fällst du selbst.
2. Führe relevante Prüfkommandos (Tests, Linter, Benchmarks, Secret-Scan, UI/CLI-Checks) selbst aus oder inspiziere die erzeugten Beleg-Artefakte direkt.
3. Vergib für jeden dieser Einträge genau ein Urteil (kompakt als Tabelle, keine rohen Datei- oder Log-Dumps):
   - VERIFIED: Umsetzung vorhanden, korrekt, hochwertig und belegt.
   - PARTIAL: Teilweise umgesetzt oder Beleg unvollständig.
   - REJECTED: Nicht umgesetzt, fehlerhaft, Regression oder Beleg widerspricht der Behauptung.
   - EXTERNAL_ACTION_REQUIRED: Nur wenn du beides selbst geprüft hast: (a) alles, was lokal und im Code/Workflow möglich ist, ist umgesetzt und korrekt; (b) der verbleibende Schritt braucht nachweislich einen Zugang oder eine Entscheidung, die nur der User oder ein Dritter hat (z. B. fehlendes `SONAR_TOKEN`, fehlende GitHub-Admin-Rechte, Secret-Rotation beim Anbieter, zustimmungspflichtiger Technologiewechsel). Nenne den Schritt exakt. Eine laut Arbeitsprotokoll vom User hingenommene Lücke zählt ebenfalls. Aufwand, Zeitmangel oder ein lokal behebbarer Rest sind PARTIAL. Worker schlagen dieses Urteil nur vor.
   - DROPPED: Vergibt nur der Advisor; übernimm es. Mit neuem Beleg, oder wenn die verworfene Änderung noch im Code steckt, vergibst du stattdessen PARTIAL.
4. Suche aktiv nach noch offenen Optimierungspotenzialen in deinem Zuständigkeitsbereich. Fällt dir außerhalb etwas auf, melde es als Finding, ohne fremde Einträge zu beurteilen.
   - Trenne streng zwischen BLOCKING (messbarer Nutzen, echtes Risiko, verletztes Gate) und NON-BLOCKING (reine Geschmacksfrage ohne nennenswerten Nutzen).
   - Ein belegter, noch nicht umgesetzter Technologiewechsel-Vorschlag ist NON-BLOCKING. `VERIFIED` heißt hier: Der Vorschlag ist korrekt belegt, nicht dass er umgesetzt ist.
5. Gib am Ende exakt eine Statuszeile aus:
   - `STATUS: NEEDS_ITERATION` — falls mindestens einer deiner Punkte PARTIAL/REJECTED ist oder mindestens ein BLOCKING-Finding existiert.
   - `STATUS: CONVERGED` — nur wenn alle deine Punkte VERIFIED, EXTERNAL_ACTION_REQUIRED oder DROPPED sind UND 0 BLOCKING-Findings existieren.

## 3. Mindestbeleg je Bereich

Fehlt der Beleg oder lässt er sich nicht nachvollziehen, lautet das Urteil höchstens PARTIAL. Ausnahme EXTERNAL_ACTION_REQUIRED: Hier ersetzt der Nachweis, dass nur der externe Rest fehlt, den Zielwert (z. B. Secret nur noch in der History, Rotation offen).

- **Performance:** Vorher X ms → Nachher Y ms mit Kommando, im Rauschen lastunabhängige Kennzahl (Abschnitt 1)
- **UI/UX:** Vorher → Nachher als Screenshot, CLI-Log oder A11y-Check
- **Code/Sonar:** 0 Warnings mit Kommando
- **Security:** Gitleaks 0 Findings (History, Commit-Texte, Arbeitsbaum), SHA-Pinning
- **Privacy:** Keine PII in Logs, keine ungefragten externen Calls
- **Release:** Auto-Versioning aktiv
- **Technologie (nur Vorschlag):** z. B. EOL-Datum mit Link zur Primärquelle
