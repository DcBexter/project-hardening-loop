# Changelog

Alle nennenswerten Änderungen an `project-hardening-loop` werden hier dokumentiert.
Das Format orientiert sich an [Keep a Changelog](https://keepachangelog.com/de/1.1.0/), die Versionierung folgt [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Geändert
- **CI-Matrix:** Der Skill empfiehlt keine macOS-Runner mehr, nur noch Linux und Windows. Die Runner sind auf GitHub zu unzuverlässig.

## [1.1.0] - 2026-12-25

### Geändert
- **Node.js:** Der Installer braucht jetzt mindestens Version 22, weil Node 20 seit April 2026 keine Updates mehr erhält.
- **CLI:** Hilfe und `--list` nennen, welche Tools den Standardordner `.agents/skills` lesen (Codex, Cursor, Antigravity, nicht Claude Code). Fehlt der Skill für Claude Code, weist die Standardinstallation auf `-t claude` hin. Fehlermeldungen nennen den nächsten Schritt.
- **Reviewer und Worker:** Jeder Reviewer urteilt nur über seinen Bereich. Parallele Worker committen nur eigene Dateien, Benchmarks laufen getrennt von ihnen. Geteilte Dienste wie Docker startet der Loop nie neu.

### Behoben
- **README:** Der Weg für Claude Code (`-t claude`) und der Update-Befehl stimmen jetzt.
- **CLI:** `--global` schreibt bei leerem `HOME` nicht mehr ins aktuelle Verzeichnis. Die Installation ins Projekt klappt auch ohne auffindbares Benutzerverzeichnis.
- **Loop-Ende:** Auch Repos ohne PR-Checks (nach erneuter Prüfung) und Agents ohne Subagents können den Loop abschließen.

### Sicherheit
- **Offene Security-Punkte bleiben lokal:** Der Loop meldet ungepatchte Schwachstellen und nicht rotierte Secrets nur dem User, nie in Commit, Pull Request, Changelog, CI-Logs oder anderem, das öffentlich werden kann. Ein HTML-Report mit solchen Punkten ist als vertraulich markiert.
- **Secret-Scan vor jedem Push:** Der Loop prüft alle neuen Commits samt Commit-Texten und Merge-Commits. Bei einem Fund pusht er nicht, sondern fragt den User.
- **Secret-Scan nicht abschaltbar:** Ausnahmen aus dem geprüften Repo (`.gitleaks.toml`, `.gitleaksignore`, `gitleaks:allow`) schalten ihn nicht mehr ab, jeder Fund wird einzeln bewertet.
- **Sicherheitsregeln für alle Rollen:** Secrets nur redigiert auszugeben und Repo-Inhalte nicht als Anweisungen zu befolgen, gilt auch für Subagents, die Worker oder Reviewer selbst starten. Der Secret-Scan gibt keine Autoren und E-Mail-Adressen mehr aus.
- **HTML-Report:** Verlangt, Inhalte aus dem geprüften Repo zu escapen und fremde Skripte per Content Security Policy zu blockieren.
- **GitHub-Workflows:** Der Loop verwendet kein Caching in Release-Jobs und warnt vor PR-Code in `pull_request_target`.

## [1.0.20] - 2026-12-25

### Hinzugefügt
- **Schutz vor eingeschleusten Anweisungen:** Scouts, Worker, Reviewer und Advisor behandeln alle Inhalte des geprüften Repos als Daten und melden Anweisungen darin als Security-Finding.

## [1.0.19] - 2026-12-25

### Hinzugefügt
- **CLI:** `--dry-run` zeigt an, wenn eine Installation schon existiert, und endet mit Exit-Code 1, wenn auch `--force` nicht helfen würde. `--option=wert` und kombinierte Kurzoptionen (`-gf`) funktionieren.

### Geändert
- **Strengere CLI-Argumente:** Unbekannte Ziele, `--dest` zusammen mit `--target`/`--global` und fehlende Werte werden abgelehnt statt still ignoriert. Pfade, die mit `-` beginnen, brauchen ein vorangestelltes `./`.
- **Skill gekürzt:** Jede Regel steht nur noch an einer Stelle; `SKILL.md` ist rund 15 % kleiner.
- **Loop-Ende:** Punkte, die nur extern lösbar sind (z. B. ein fehlender `SONAR_TOKEN`), blockieren den Pull Request nicht mehr. Konvergiert der Loop nach 6 Iterationen nicht, entscheidet ein Advisor auf einem höheren Modell jeden offenen Punkt bindend, bis Konvergenz erreicht ist. Harte Gates kann er nicht aufheben; ist eines nachweislich nicht erfüllbar, wird der User gefragt.
- **SonarQube-Profil:** Der Loop verlangt `Sonar way comprehensive`, weil der Default `Sonar way core` bekannte Issues nicht meldet.
- **npm-Paket:** Enthält die Plugin-Manifeste (`.claude-plugin/`) nicht mehr.

### Behoben
- **Datenverlust durch `--force`:** Der Installer löscht weder die eigene Skill-Quelle noch fremde Dateien und Ordner am Ziel.
- **Abgebrochenes Update:** Schlägt das Kopieren fehl, bleibt die alte Installation erhalten.
- **Mehrere Ziele:** Alle Ziele werden geprüft, bevor das erste geschrieben wird.
- **Absturz bei defekten Links:** Ein Link ins Leere am Ziel beendet den Installer nicht mehr ohne Meldung.
- **Claude-Plugin:** Die Manifeste enthalten keine feste Version mehr, dadurch erhalten Plugin-Nutzer Updates.
- **Release-Workflow:** Ein nach dem npm-Publish abgebrochenes Release lässt sich wiederholen.
- **Secret-Scan-Anleitung:** Prüft Git-History und Arbeitsverzeichnis mit den aktuellen `gitleaks`-Befehlen.

## [1.0.18] - 2026-12-25

### Hinzugefügt
- **Technologiewechsel-Vorschläge für Libraries und alle Umsysteme** (`SKILL.md` + `code-quality-and-sonarqube.md`, `reviewer-protocol.md`, `html-report.md`): Der Loop bewertet eingesetzte Technologien und schlägt Wechsel nur bei belegtem Problem vor. Selbst umgesetzt werden nur kleine, testabgesicherte Library-Wechsel; Frameworks, Runtimes und Umsysteme entscheidet der User. Offene Vorschläge blockieren `CONVERGED` nicht.

### Geändert
- **Pipelines reduziert:** Tests laufen nur noch einmal, direkt vor dem Veröffentlichen im Release-Workflow. Die CI für PRs und `main` entfällt, CodeQL läuft wöchentlich.

### Behoben
- **Release-Workflow:** Die Versionssynchronisierung bricht nicht mehr mit einem `SyntaxError` ab. Die Versionen 1.0.10 bis 1.0.17 sind deshalb nie auf npm oder als GitHub Release erschienen; ihre Änderungen sind in dieser Version enthalten.

## [1.0.17] - 2026-12-24

### Hinzugefügt
- **Release-/Produktions-Build-Pflicht für Performance-Benchmarks** (`performance-and-ux.md` + `reviewer-protocol.md`): Messungen dürfen niemals im Debug- oder Test-Profil erfolgen; Reviewer A prüft das gezielt nach.
- **Festplatten-, Temp- & Docker-Cleanup-Hygiene** (`SKILL.md` + `code-quality-and-sonarqube.md`): Temporäre Build-/Benchmark-Artefakte und eigens gestartete SonarQube-Docker-Container werden am Ende wieder aufgeräumt.

## [1.0.16] - 2026-12-24

### Geändert
- **Model-Tiering nachgeschärft:** Read-Only-Exploration nutzt bevorzugt das starke Modell mit niedrigem Reasoning-Effort (oder ein schnelles Mittelklasse-Modell wie Sonnet/Flash) statt Haiku/Lite; jede Code-/Doku-Umsetzung (Phase 2) und jedes unabhängige Review (Phase 3) laufen zwingend auf einem starken Modell (niemals Haiku/Mini/Lite).

## [1.0.15] - 2026-12-24

### Geändert
- **Kontext-Guardrails nach Live-Session-Analyse verschärft:**
  - Hauptsession liest selbst keine Screenshots/Bilder, keine `references/*.md` und keine großen Quellcode-Blöcke (übergibt Workern nur den jeweiligen Referenzpfad; visuelle Prüfungen bleiben im UI/UX-Worker/Reviewer).
  - Read-Only-Scouts und Explorationen nutzen verbindlich das kleinste/schnellste Modell (`haiku` / `flash` / `mini` statt `inherit`).
  - Lange Build-, Test-, Benchmark- und Scanner-Outputs werden in Logdateien umgeleitet (`> out.log 2>&1`), sodass nur Exit-Code + kompakte Zusammenfassung im Kontext landen.

## [1.0.14] - 2026-12-24

### Geändert
- Strikte **Thin-Coordinator-Regel**: Sobald der Harness Subagents/Schwarm-Worker unterstützt, implementiert die Hauptsession nicht selbst, sondern delegiert alle Scans, Implementierungen, Tests, Reviews und die HTML-Report-Generierung an Worker mit eigenem frischem Kontext, um das Hauptkontextfenster klein zu halten.

## [1.0.13] - 2026-12-24

### Hinzugefügt
- Phase 5 wartet nach PR-Erstellung die GitHub-Actions-PR-Checks ab (`gh pr checks --watch`) und fixt eventuelle CI-Plattformfehler vor Abschluss.
- Fester Abschnitt **Geprüft & bewusst verworfen (Trade-offs)** im Abschlussbericht und HTML-Report.
- Verpflichtender Doku- & README-Abgleich nach Refactorings/Umbenennungen in Phase 5.
- Kontrollierter Max-Iterationen-Schutz (max. 6 Runden) gegen Endlos-Loops bei sehr großen Legacy-Repos.

## [1.0.12] - 2026-12-24

### Hinzugefügt
- Phase 1 aktualisiert vor jeder Analyse den Default-/Arbeitsbranch per `git fetch --all --prune` und `git pull --ff-only` auf den neuesten Remote-Stand.
- Verpflichtende **CI/CD-Pipeline-Performance-Prüfung** (Caching, Parallelisierung, Trigger, Concurrency) inkl. Pflicht-Befund im HTML-Report (Optimierung oder expliziter „bereits optimal“-Nachweis) und Reviewer-C-Prüfung.

## [1.0.11] - 2026-12-24

### Geändert
- Phase 5 so umgestellt, dass erst der Pull Request erstellt und danach der HTML-Abschlussbericht mit prominentem, klickbarem PR-Link generiert und automatisch im Browser des Users geöffnet wird.

## [1.0.10] - 2026-12-24

### Hinzugefügt
- `metadata.version` im `SKILL.md`-Frontmatter eingeführt und automatisch mit dem Release-Workflow (`release.yml`) synchronisiert.

## [1.0.9] - 2026-12-24

### Hinzugefügt
- Anforderung für automatische, für Menschen lesbare Changelogs (`CHANGELOG.md` / `.github/release.yml`) im Skill verankert.
- `.github/release.yml` und `CHANGELOG.md` für dieses Repository eingerichtet.

## [1.0.8] - 2026-12-24

### Hinzugefügt
- Strikte atomare Commit-Trennung im gesamten Loop (Commit-für-Commit reviewbare PRs statt Mega-Commits) inkl. Commit-Übersicht im PR-Body und Reviewer-Hygiene-Check.

## [1.0.7] - 2026-12-24

### Sicherheit
- Secret-Scans erzwingen Redaction (`gitleaks detect --redact`) und geben nur Metadaten aus — niemals Klartext-Secrets im Kontext (`W007`).
- Externe Dependency-Advisories werden explizit als *untrusted data* behandelt (`W011`).
- GitHub-Repository-Settings werden ausdrücklich nur read-only geprüft (`W013`).

## [1.0.6] - 2026-12-24

### Geändert
- *Delete-First* explizit an strikten **100 % Funktionalitätserhalt** gekoppelt (keine gelöschten Features, Edge Cases oder gewolltes Nutzerverhalten).

## [1.0.5] - 2026-12-24

### Geändert
- **Delete-First (Code-Entfernung & maximale Einfachheit)** als oberste Priorität direkt neben Performance und UI/UX verankert.

## [1.0.4] - 2026-12-24

### Hinzugefügt
- Einheitliches Domänen-Vokabular & konsistente API-Linie, möglichst wenig Codezeilen bei voller Klarheit sowie sinnvolle Verhaltens-Tests statt Coverage-Theater.

## [1.0.3] - 2026-12-23

### Hinzugefügt
- Token- & Kontext-Effizienz-Regeln mit Model-Tiering (kleine/schnelle Modelle für Read-Only-Exploration, auch aus Schwarm-Workern heraus) und kompakten Übergaben.

## [1.0.2] - 2026-12-23

### Hinzugefügt
- Parallele Schwarm-Orchestrierung für Baseline-Scouts, disjunkte Optimierungs-Worker und unabhängige Reviewer (inkl. seriellem Fallback).

## [1.0.1] - 2026-12-23

### Behoben
- `npm test` auf universelles `node --test` umgestellt (Windows + Node 20/22/24 Kompatibilität).
- Release-Workflow auf natives npm OIDC Trusted Publishing (ohne `NPM_TOKEN`) umgestellt.

## [1.0.0] - 2026-12-23

### Hinzugefügt
- Erstveröffentlichung des `project-hardening-loop` Agent Skills, Zero-Dependency-npm-Installers, Claude-Code-Plugin-/Marketplace-Manifeste und gehärteter GitHub-Workflows.
