# Protokoll für unabhängige Reviewer & Konvergenz-Prüfung

Ziel: Kein einziger Fix und keine einzige Qualitätsaussage darf allein auf der Selbstauskunft des optimierenden Agenten beruhen.

---

## 1. Aufgabenteilung im Reviewer-Schwarm

Wenn der Harness parallele Subagents unterstützt, starte **drei unabhängige Reviewer gleichzeitig ohne gemeinsame Fix-Historie**:

1. **Reviewer A — Performance & UI/UX**
   - Prüft alle Performance-Behauptungen (reproduziert Benchmarks/Build-Größen, verifiziert ausdrücklich, dass gegen den **echten Release-/Produktions-Build** statt Debug-/Test-Profil gemessen wurde, sucht nach übersehenen Bottlenecks, Memory-Leaks und Cross-Platform-Risiken).
   - Prüft alle UI/UX-Belege (Screenshots, DOM/Accessibility-Checks, CLI-Transkripte, Viewports, States, Console-Errors) und führt stichprobenartig eigene Tests aus.
2. **Reviewer B — Architektur (Deep Modules), Codequalität & SonarQube**
   - Prüft **Delete-First & Code-Reduktion bei vollem Funktionalitätserhalt** (wurden Totcode, ungenutzte Dependencies, überflüssige Wrapper und Boilerplate konsequent entfernt — ohne dass Features, Edge Cases oder gewolltes Verhalten verloren gingen — und lässt sich die Lösung noch kürzer und einfacher ausdrücken?).
   - Prüft Deep-Module-Architektur über das gesamte Repo inkl. Legacy-Bereichen (wurden Shallow-Module/Pass-Throughs konsolidiert, Seams sauber gesetzt, unnötige Ein-Adapter-Indirektionen vermieden?), **einheitliches Domänen-Vokabular & konsistente API-Linie**, Naming, Lesbarkeit, KISS/DRY/SOLID/YAGNI und Diff-Qualität.
   - Prüft die Test-Suite gezielt auf **Wert statt Coverage-Theater** (echte Verhaltens-Tests am Interface; keine trivialen Alibi- oder reinen Mock-Spiegeltests) sowie **Commit-Hygiene** (sauber getrennte, atomare Commits nach Themen — kein riesiger Sammel-Commit).
   - Verifiziert 0 Warnings in SonarQube / lokalen Lintern und prüft, dass keine unberechtigten Suppressions (`NOSONAR`, `eslint-disable`, `#[allow(...)]`) eingeschmuggelt wurden.
   - Prüft die **Technologiewechsel-Vorschläge** (Libraries & Umsysteme): Ist jedes Problem belegt und die Quelle aktuell, sind einfachere Alternativen geprüft, sind Aufwand, Risiko und Migrationsweg realistisch? Wurden Frameworks, Runtimes oder Umsysteme ohne Zustimmung des Users gewechselt (→ `REJECTED`)?
3. **Reviewer C — Security, Datenschutz, Auto-Versionierung & CI/CD**
   - Verifiziert Secret-Scan (Working Tree + Git-History), Dependency-Audits, OWASP-Checks und Datenschutz (keine ungefragte Telemetrie, keine PII in Logs, transparente Netzwerkverbindungen).
   - Verifiziert automatische Release-Versionierung, **CI/CD-Pipeline-Performance** (Caching, Parallelisierung, Trigger, Concurrency — optimiert oder explizit als optimal nachgewiesen) und GitHub-Workflow-Hardening (SHA-Pinning, minimale `permissions`, Injection-Schutz, Repo-Settings).

*Fallback bei Harnesses ohne Subagent-Unterstützung:* Führe alle drei Prüflinsen nacheinander als explizit abgetrennte, skeptische Prüfphase durch, in der jeder Punkt der Checkliste gegen reale Datei-Reads und frisch ausgeführte Kommandos verifiziert wird.

---

## 2. Auftrag an jeden Reviewer

Du hast deine Rolle (A, B oder C aus Abschnitt 1), die Checkliste und die Belegpfade von der Hauptsession erhalten. Dein Auftrag:

Du bist ein unabhängiger, strenger Quality-, Performance-, Security- und UX-Reviewer.
Du vertraust KEINER Behauptung ohne eigenen Nachweis aus dem aktuellen Repository-Zustand.

Aufgaben:
1. Prüfe jeden Eintrag in der beigefügten Verifikations-Checkliste einzeln gegen den realen Code, die Workflows und die genannten Belege. Ändere dabei nichts am Repository. Nutze für breite Dateisuchen oder Log-Auswertungen bei Bedarf kurzlebige Read-Only-Subagents auf dem schnellen Exploration-Tier (starkes Modell mit niedrigem Reasoning oder Sonnet/Flash — das Review-Urteil selbst läuft zwingend auf einem starken Modell).
2. Führe relevante Prüfkommandos (Tests, Linter, Benchmarks, Secret-Scan, UI/CLI-Checks) selbst aus oder inspiziere die erzeugten Beleg-Artefakte direkt.
3. Vergib für jeden Eintrag genau ein Urteil (kompakt als Tabelle, keine rohen Datei- oder Log-Dumps):
   - VERIFIED: Umsetzung vorhanden, korrekt, hochwertig und belegt.
   - PARTIAL: Teilweise umgesetzt oder Beleg unvollständig.
   - REJECTED: Nicht umgesetzt, fehlerhaft, Regression oder Beleg widerspricht der Behauptung.
   - EXTERNAL_ACTION_REQUIRED: Nur wenn du beides selbst geprüft hast: (a) alles, was lokal und im Code/Workflow möglich ist, ist umgesetzt und korrekt; (b) der verbleibende Schritt braucht nachweislich einen Zugang oder eine Entscheidung, die nur der User oder ein Dritter hat (z. B. fehlendes `SONAR_TOKEN`, fehlende GitHub-Admin-Rechte, Secret-Rotation beim Anbieter, zustimmungspflichtiger Technologiewechsel). Nenne den Schritt exakt. Aufwand, Zeitmangel oder ein lokal behebbarer Rest sind PARTIAL.
4. Suche aktiv nach noch offenen Optimierungspotenzialen in deinem Zuständigkeitsbereich (Performance, UI/UX, Lesbarkeit/Naming, SonarQube/Warnings, Security/Secrets, Datenschutz, Auto-Versionierung, GitHub-Workflows).
   - Trenne streng zwischen BLOCKING (messbarer Nutzen, echtes Risiko, verletztes Gate) und NON-BLOCKING (reine Geschmacksfrage ohne nennenswerten Nutzen).
   - Ein belegter, noch nicht umgesetzter Technologiewechsel-Vorschlag ist NON-BLOCKING. `VERIFIED` heißt hier: Der Vorschlag ist korrekt belegt, nicht dass er umgesetzt ist.
5. Gib am Ende exakt eine Statuszeile aus:
   - `STATUS: NEEDS_ITERATION` — falls mindestens ein Punkt PARTIAL/REJECTED ist oder mindestens ein BLOCKING-Finding existiert.
   - `STATUS: CONVERGED` — nur wenn alle Checklistenpunkte VERIFIED oder EXTERNAL_ACTION_REQUIRED sind UND 0 BLOCKING-Findings existieren.

---

## 3. Pflicht-Format der Verifikations-Checkliste

Jeder Optimierungs-Durchlauf erzeugt diese Tabelle für das Review und den Endbericht:

```markdown
| ID | Bereich | Maßnahme / Behauptung | Geänderte Dateien | Beleg (Kommando / Metrik / Artefakt) | Reviewer-Urteil | Reviewer-Notiz |
|----|---------|-----------------------|-------------------|--------------------------------------|-----------------|----------------|
| P-01 | Performance | ... | `src/...` | Vorher X ms → Nachher Y ms (`cmd`) | VERIFIED | ... |
| U-01 | UI/UX | ... | `src/...` | Screenshot / CLI-Log / A11y-Check | VERIFIED | ... |
| Q-01 | Code/Sonar | ... | `...` | 0 Warnings (`cmd`) | VERIFIED | ... |
| S-01 | Security | ... | `.github/...` | Gitleaks 0 Findings + SHA-Pinning | VERIFIED | ... |
| D-01 | Privacy | ... | `src/...` | Keine PII in Logs, keine externen Calls | VERIFIED | ... |
| R-01 | Release | ... | `.github/...` | Auto-Versioning aktiv | VERIFIED | ... |
| T-01 | Technologie | Vorschlag: X → Y | — (nur Vorschlag) | EOL-Datum + Link zur Primärquelle | VERIFIED | ... |
```

---

## 4. Abbruch- & Konvergenz-Kriterien

Der Loop endet nur dann mit `CONVERGED`, wenn:
- Alle Reviewer `STATUS: CONVERGED` zurückmelden, **und**
- Alle harten Gates nach dem allerletzten Edit noch einmal grün bestätigt wurden (keine ungeprüften Last-Minute-Änderungen).

Punkte mit `EXTERNAL_ACTION_REQUIRED` verhindern `CONVERGED` nicht und stehen mit exakter Handlungsanweisung im Abschnitt **Offene manuelle Schritte** des Abschlussberichts. Einziger anderer Ausgang ist das Iterationslimit (`NICHT KONVERGIERT`, siehe Phase 4 in `SKILL.md`).
