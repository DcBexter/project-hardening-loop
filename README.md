<h1 align="center"><img src="packaging/logo.svg" alt="Project Hardening Loop" width="800"></h1>

<p align="center">
<a href="../../releases/latest"><img src="https://img.shields.io/github/v/release/DcBexter/project-hardening-loop?label=Version" alt="Version"></a>
<a href="https://www.npmjs.com/package/project-hardening-loop"><img src="https://img.shields.io/npm/v/project-hardening-loop?label=npm" alt="npm"></a>
<a href="../../actions/workflows/release.yml"><img src="https://img.shields.io/github/actions/workflow/status/DcBexter/project-hardening-loop/release.yml?label=Release" alt="Release"></a>
<a href="../../actions/workflows/codeql.yml"><img src="https://img.shields.io/github/actions/workflow/status/DcBexter/project-hardening-loop/codeql.yml?branch=main&amp;label=Sicherheit" alt="Sicherheit"></a>
<a href="https://ko-fi.com/DcBexter"><img src="https://img.shields.io/badge/Ko--fi-unterst%C3%BCtzen-FF5E5B?logo=kofi&amp;logoColor=white" alt="Ko-fi"></a>
</p>

<p align="center"><b>Belegbasierter Optimierungs- und Hardening-Loop für KI-Coding-Agents</b><br>
Für Antigravity, Claude Code, Codex CLI und Cursor — kostenlos und ohne eigene Telemetrie</p>

`project-hardening-loop` ist ein portabler Agent Skill nach dem offenen Agent-Skills-Standard. Er führt ein bestehendes Projekt und seine GitHub-Workflows systematisch durch einen geschlossenen Optimierungs- und Review-Loop — bis alle Qualitäts-Gates grün sind, unabhängige Reviewer jede einzelne Maßnahme verifiziert haben, ein fertiger Pull Request steht und ein offline-fähiger Vorher→Nachher-HTML-Report vorliegt.

## Schwerpunkte im Loop

1. **Cross-Platform-Performance (höchste Priorität):** Messbare Optimierung von Startup, Hot Paths, Speicherverbrauch, Bundle-/Binary-Größe und Build-Zeiten mit reproduzierbaren Vorher/Nachher-Benchmarks.
2. **Klares UI & klare UX (höchste Priorität):** Systematische Prüfung von Web-, Desktop-, Mobile- und CLI-Oberflächen (Viewports, Light/Dark, Loading/Empty/Error-States, Accessibility, 0 Console-Errors) mit realen Testbelegen.
3. **Delete-First, Architektur (Deep Modules) & Einheitlichkeit:** Vor jedem Umbau zuerst Totcode, ungenutzte Dependencies, redundante Wrapper und Boilerplate abbauen, vollständiger Repo-Scan inkl. Legacy-Bereichen (priorisiert nach Impact statt `git log`-Tunnelblick), flache Module zu tiefen Modulen konsolidieren, einheitliches Domänen-Vokabular & konsistente API-Pfade, KISS/DRY/SOLID/YAGNI sowie nur sinnvolle Verhaltens-Tests (kein Coverage-Theater).
4. **SonarQube (Zero-Warning-Gate):** Strenges Quality Gate bis **0 Warnings / 0 Bugs / 0 Vulnerabilities / 0 Code Smells** (inkl. lokalem 0-Warning-Fallback, falls kein SonarQube-Server verbunden ist).
5. **Security-Review-Loop & Secret-Scanning:** Code + komplette Git-History nach Secrets durchsuchen, Dependency-/OWASP-Checks, GitHub-Workflow-Hardening (SHA-Pinning, Least Privilege, Injection-Schutz); Repo-Settings werden nur geprüft, nicht geändert.
6. **Datenschutz (Privacy by Design):** Datenminimierung, keine ungefragte Telemetrie, keine PII in Logs, sichere lokale Speicherung und klare Transparenz über ausgehende Verbindungen.
7. **Automatische Release-Versionierung:** Pipeline-gestützte Versionierung statt manueller Nummern-Pflege.
8. **Technologiewechsel-Vorschläge:** Prüft Libraries, Frameworks und alle Umsysteme (Datenbank, Auth, Hosting, CI, Dritt-APIs …) und empfiehlt Wechsel nur bei belegtem Problem — größere Wechsel werden vorgeschlagen, nie ungefragt umgesetzt.
9. **Dünner Koordinator, Schwarm-Parallelisierung & Token-Effizienz:** Die Hauptsession orchestriert nur und implementiert nicht selbst — alle Scans, disjunkten Optimierungs-Implementierungen, 3 unabhängigen Reviews und der HTML-Report laufen in spezialisierten Schwarm-Workern mit eigenem Kontext; konvergiert der Loop nach 6 Iterationen nicht, entscheidet ein Advisor auf einem höheren Modell jeden offenen Punkt; bei `CONVERGED` entstehen ein Commit-für-Commit reviewbarer PR und ein offline-fähiger Single-File-HTML-Report mit eingebetteten Vorher→Nachher-Screenshots und Benchmarks.

## Installieren

Für die beiden `npx`-Wege wird [Node.js](https://nodejs.org/) ab Version 22 gebraucht (`skills` CLI: ab 22.20).

### Über `skills` CLI (Claude Code, Codex CLI, Cursor, Antigravity)

```bash
npx skills add DcBexter/project-hardening-loop
```

Dieses fremde Werkzeug sendet standardmäßig Nutzungsdaten an skills.sh, mit der Umgebungsvariable `DISABLE_TELEMETRY=1` nicht.

### Über npm / `npx` (ohne Laufzeitabhängigkeiten)

```bash
# Claude Code: ins Projekt (.claude/skills/)
npx project-hardening-loop -t claude

# Codex, Cursor und Antigravity: ins Projekt (.agents/skills/, liest Claude Code nicht)
npx project-hardening-loop

# Global im Benutzerverzeichnis statt im Projekt: -g ergänzen, mehrere Ziele mit Komma trennen
npx project-hardening-loop -t claude,codex -g

# Alle Ziele mit Tools und Pfaden anzeigen
npx project-hardening-loop --list
```

**Aktualisieren:** denselben Befehl mit denselben Optionen (`-t`, `-g`) wie bei der Installation ausführen, mit `@latest` und `--force`. Das ersetzt auch eigene Dateien im Skill-Ordner. Beispiel:

```bash
npx project-hardening-loop@latest -t claude -g --force
```

### Claude Code Plugin-Marktplatz

```bash
claude plugin marketplace add DcBexter/project-hardening-loop
claude plugin install project-hardening-loop@dcbexter-skills
```

## So geht’s

Nach der Installation den Skill einfach im Zielprojekt auslösen:

```text
Nutze den Skill project-hardening-loop und optimiere dieses Projekt sowie alle GitHub-Workflows vollständig.
Fokus: maximale Performance auf allen Zielsystemen, klares UI/UX mit realen Testbelegen, 0 Warnings in SonarQube/Lintern, Secret- & Privacy-Audit, automatische Release-Versionierung, unabhängige Reviewer-Gegenprüfung im Loop bis nichts mehr zu optimieren ist, abschließender PR und Vorher/Nachher-HTML-Report.
```

## Gut zu wissen

- **Datenschutz:** Der npm-Installer hat **0 externe Abhängigkeiten**, telefoniert nicht nach Hause und kopiert ausschließlich die lokalen Markdown-Dateien des Skills. Auch der erzeugte HTML-Report ist komplett offline-fähig ohne externe CDNs oder Tracker.
- **Kein Lock-in:** Alle Anweisungen sind reine Markdown-Dateien unter `skills/project-hardening-loop/` und lassen sich direkt lesen, forken und anpassen.

---

[MIT-Lizenz](LICENSE) · [Fehler melden](../../issues) · [Sicherheitslücke melden](SECURITY.md) · [Mitentwickeln](CONTRIBUTING.md) · [Weitere Programme](https://dcbexter.github.io)
