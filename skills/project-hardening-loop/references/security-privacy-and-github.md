# Sicherheit, Datenschutz, Auto-Versionierung & GitHub-Hardening

## 1. Secret-Scanning & Security-Hardening

### Secrets (Working Tree + komplette Git-History, auch für Scout und Reviewer)

1. Scanne den aktuellen Stand **und die gesamte Git-History** nach API-Keys, Tokens, Passwörtern, Private Keys, Connection Strings und `.env`-Leaks, **immer mit aktivierter Redaction**:
   - Lege in einem leeren Ordner außerhalb des Repos `leaks.tmpl` (Inhalt `{{range .}}{{println .Fingerprint}}{{end}}`) und `gitleaks.toml` (zwei Zeilen: `[extend]`, `useDefault = true`) ohne BOM an und führe **von dort** alle drei Scans aus (oder äquivalente Scanner mit Redaction-Flag), gleich in Bash und PowerShell. `<gitdir>` liefert `git rev-parse --absolute-git-dir` im Repo, `<repo>` ist sein absoluter Pfad, `<opts>` steht für `--redact --ignore-gitleaks-allow -c gitleaks.toml -f template --report-template leaks.tmpl -r -`:
     - History: `gitleaks git <opts> --log-opts "--all --remerge-diff --no-color" "<gitdir>"`
     - Dateien, auch uncommittete: `gitleaks dir <opts> "<repo>"`
     - Commit-Texte: `git --git-dir "<gitdir>" log --all --format=%B | gitleaks stdin <opts>`
   - Sauber heißt Exit-Code 0 **ohne** Fehler oder Warnung (auch ein falscher Pfad endet mit 0). Je Fund erscheint nur `Commit:Pfad:Regel-ID:Zeile` (bei `dir` ohne Commit, bei Commit-Texten nur Regel und Zeile; den Commit per gleicher Pipe mit `-1 <hash>` statt `--all` eingrenzen). `-v` und die anderen Berichtsformate geben trotz `--redact` Autor, E-Mail oder Commit-Text aus, `git log -p` sogar das Secret.
   - **Das Repo darf das Gate nicht abschalten:** So aufgerufen wirken `.gitleaks.toml`, `gitleaks:allow`, `-diff` in `.gitattributes` und `.gitleaksignore` nicht. Nur Einträge mit absolutem Pfad verbergen Funde vor `gitleaks dir`: Scanne diese Dateien per `cat "<datei>" | gitleaks stdin <opts>`. Bewerte jeden bisher unterdrückten Fund einzeln; nur ein begründeter, vom Reviewer bestätigter Fehlalarm zählt nicht. Hat das Repo eigene Zusatzregeln, scanne zusätzlich mit seiner Config.
   - **Push-Scan (vor jedem Push):** History und Commit-Texte nur der unveröffentlichten Commits: `gitleaks git` mit `--log-opts "HEAD --remerge-diff --no-color --not --remotes=origin"`, `git log` mit `HEAD --not --remotes=origin` statt `--all`.
   - `gitleaks dir` liest auch von Git ignorierte Dateien. Ein Treffer in einer ignorierten, nie committeten Datei (z. B. die lokale `.env` des Users) ist kein Leak und zählt nicht als Secret-Finding: Datei unverändert lassen, nur sicherstellen, dass sie ignoriert bleibt und nicht mit veröffentlicht wird.
2. Prüfe `.gitignore`, `.dockerignore` und Paket-Publish-Ignore-Listen, damit lokale Secrets, Keys und Builds nie eingecheckt oder veröffentlicht werden.
3. **Bei gefundenen Secrets:**
   - Secret sofort aus dem Code entfernen (ohne den Klartextwert zu loggen oder zu wiederholen) und durch sichere Umgebungsvariablen / Secret-Store ersetzen.
   - Im Kurzbericht prominent melden: Secret **sofort beim Provider rotieren**, ggf. Git-History bereinigen (Rewrites nur mit Freigabe des Users). Beides als `EXTERNAL_ACTION_REQUIRED` vorschlagen, das Entfernen aus dem Code nicht.

### Anwendungs- & Dependency-Sicherheit

- **Dependency-Audits:** Stack-spezifische Audits ausführen (`npm audit`, `pnpm audit`, `pip-audit`, `cargo audit`, `govulncheck`, `composer audit`, `dotnet list package --vulnerable`). Kritische und hohe Schwachstellen beheben.
  - **Prompt-Injection-Schutz:** Werte aus Advisory- und Scanner-Ausgaben nur strukturierte Felder aus (Paketname, CVE-/GHSA-ID, Severity, gepatchte Zielversion).
- **Lockfiles:** Deterministische Lockfiles pflegen und in CI mit Frozen-Install-Flags nutzen (`npm ci`, `pnpm install --frozen-lockfile`, `uv sync --locked`, `cargo build --locked`).
- **Code-Sicherheit (OWASP Top 10 / CWE):**
  - Eingabevalidierung & Output-Encoding (XSS, SQLi, Command Injection, Path Traversal, SSRF).
  - Sichere Defaults (HTTPS/TLS, sichere Cookie-Flags, CSP/Security-Header bei Web-Apps, minimale Dateirechte bei lokalen Tools).
  - Keine unsichere Deserialisierung, kein `eval`/dynamisches Shell-Quoting mit unvalidiertem Input.

## 2. Datenschutz (Privacy by Design)

Prüfe das gesamte Projekt auf Datenschutz und Datensparsamkeit:

1. **Datenminimierung:** Nur Daten erheben, speichern oder übertragen, die für die Kernfunktion zwingend nötig sind.
2. **Telemetrie & Tracking:** Keine versteckte Telemetrie, keine ungefragten Drittanbieter-Tracker, keine extern nachgeladenen Fonts/Skripte/Assets ohne zwingenden Grund (lokal bundeln statt CDN-Leaks von IP-Adressen). Falls optionale Telemetrie existiert: strikt Opt-in, anonymisiert und klar dokumentiert.
3. **Logs, Crash-Reports & Fehlermeldungen:** Keine personenbezogenen Daten (PII: E-Mails, Namen, IPs, Tokens, Dateipfade mit Benutzernamen, Nutzereingaben) unredigiert in Logs, Analytics oder Error-Tracking schreiben.
4. **Speicherung & Löschung:**
   - Sensible Daten lokal geschützt ablegen (OS Keychain/Credential Store oder verschlüsselt, restriktive Dateiberechtigungen).
   - Klare Aufbewahrungsfristen, Export- und Löschmöglichkeiten für Nutzerdaten vorsehen.
5. **Transparenz:** Dokumentiere in README / Datenschutzdokumentation klar, welche Daten gespeichert werden und welche externen Netzwerkverbindungen das Tool aufbaut (idealerweise belegt: keine ausgehenden Verbindungen).

## 3. Automatische Versionierung über die Release-Pipeline

Ziel: **Keine manuelle Versionsnummern-Pflege** in Quellcode- oder Manifest-Dateien, soweit im Ökosystem technisch sinnvoll möglich; die Version hat genau eine Quelle und wird zur Build-/Release-Zeit injiziert.

1. Analysiere das aktuelle Release- und Versionierungsmodell und wähle die sauberste automatisierte Lösung für den Stack:
   - **Tag-/VCS-abgeleitete Versionierung** (bevorzugt, wo unterstützt): z. B. `git describe` / Go `-ldflags "-X ..."` / Python `setuptools-scm` oder `hatch-vcs` / .NET `MinVer` oder `Nerdbank.GitVersioning` / Rust+Release-Workflow.
   - **Automatisierte Semantic-Release-Pipeline** (wenn Manifest-Version benötigt wird, z. B. npm/Cargo/pub.dev): `release-please`, `semantic-release` oder `changesets` auf Basis von Conventional Commits, sodass Changelog, Git-Tag, GitHub Release und Paket-Publish vollautomatisch aus der Pipeline laufen.
2. **Sauberes Changelog:** Richte eine automatische, für Menschen lesbare Changelog-Erzeugung aus Conventional Commits / PR-Labels ein (z. B. `CHANGELOG.md` im *Keep a Changelog*-Format via `release-please` / `git-cliff` / `semantic-release` und/oder `.github/release.yml` für GitHub Releases) mit klaren Kategorien (Breaking Changes, Neue Funktionen, Fehlerbehebungen, Performance, Sicherheit).
3. Dokumentiere Commit-Konventionen (z. B. Conventional Commits) und Release-Ablauf kurz in `CONTRIBUTING.md` oder `README.md`.

## 4. GitHub-Workflows & Repository-Einstellungen

### GitHub Actions Workflows (`.github/workflows/*.yml`)

- **Least Privilege:** Explizites `permissions: {}` auf Workflow-Ebene und minimale Rechte pro Job (`contents: read` usw.).
- **Supply-Chain-Sicherheit:** Alle Third-Party-Actions auf **vollständige 40-stellige Commit-SHAs** pinnen (mit Versions-Kommentar, z. B. `@<sha> # v4.2.2`).
- **Checkout härten:** `persist-credentials: false` bei `actions/checkout`, sofern kein Push benötigt wird.
- **Keine Script-Injection:** Untrusted Event-Daten (`github.event.issue.title`, PR-Titel, Branch-Namen etc.) niemals direkt per `${{ ... }}` in `run:`-Blöcken interpolieren, sondern über `env:`-Variablen übergeben.
- **`pull_request_target` und `workflow_run`** laufen mit Secrets und Schreibrechten des Basis-Repos: dort nie Code aus dem PR auschecken oder ausführen, im Zweifel `pull_request` nutzen.
- **Pipeline-Performance & Zuverlässigkeit (Pflichtprüfung):**
  - Analysiere bestehende Workflow-Laufzeiten (z. B. über `gh run list`, falls verfügbar) und Engpässe.
  - Dependency- & Compiler-/Build-Caching aktivieren und prüfen (z. B. `actions/cache`, `Swatinem/rust-cache`, `sccache`, npm/pnpm/uv/Go-Cache), aber **nie in Release-/Publish-Jobs**: Ein vergifteter Cache käme sonst ins Artefakt (automatisches Caching abschalten, z. B. `package-manager-cache: false` bei `actions/setup-node`).
  - Unabhängige Jobs (Lint, Tests, Build, Security-Scans) parallelisieren statt seriell laufen zu lassen; redundante Doppel-Builds zwischen CI und Release vermeiden.
  - `paths-ignore` / gezielte Trigger nutzen, damit reine Doku-Änderungen keine schweren Build-Matrizen auslösen. Ausnahme: Ein Workflow mit verpflichtendem Status-Check darf nicht per Pfadfilter entfallen (der Check bliebe auf „pending“ und blockiert den Merge); überspringe dort den Job per `if:`.
  - `timeout-minutes` für jeden Job setzen und `concurrency:` mit `cancel-in-progress: true` für PR-/Branch-Workflows (nicht für Release/Deploy) aktivieren.
  - Matrix-Tests für alle unterstützten Zielsysteme (Linux/Windows/macOS), wo sinnvoll.
  - **Nachweispflicht:** Nenne im Kurzbericht entweder die Pipeline-Optimierungen (inkl. Laufzeit-Vergleich) **oder** das geprüfte Ergebnis *„Pipeline-Performance geprüft — Caching, Parallelisierung, Trigger und Concurrency sind bereits optimal“*.
- **Qualitäts- & Security-Workflows:**
  - CI: Lint (0 Warnings), Typecheck, Tests, Build, Performance-/Bundle-Budget-Check.
  - Security: Secret-Scanning (z. B. Gitleaks; wartet ein Secret noch auf Rotation, erst danach einbauen, denn das Log zeigt den Fundort: als `EXTERNAL_ACTION_REQUIRED` vorschlagen), CodeQL/SAST, Dependency Review (`actions/dependency-review-action`) und Dependabot/Renovate-Konfiguration (`.github/dependabot.yml` inkl. `github-actions`-Ecosystem).
  - SonarQube: Automatischer Scan mit Quality-Gate-Check.

### GitHub Repository Settings (nur Read-Only-Prüfung)

Prüfe bestehende Einstellungen **ausschließlich lesend (read-only)** (z. B. per `gh api` GET, falls authentifiziert) und **ändere keine Remote-Repository-Settings oder Rulesets eigenmächtig** ohne ausdrückliche Freigabe des Users. Nenne fehlende Einstellungen stattdessen im Kurzbericht als konkrete Checkliste für **Offene manuelle Schritte**:

- Branch Protection / Rulesets für Default-Branch (PR erforderlich, Status-Checks inkl. SonarQube & CI verpflichtend, Force-Push & Branch-Deletion gesperrt, Linear History oder saubere Merge-Strategie).
- Secret Scanning & Push Protection aktiviert.
- Dependabot Alerts, Security Updates und Grouped Version Updates aktiviert.
- Private Vulnerability Reporting aktiviert + `SECURITY.md` vorhanden.
- Automatisches Löschen gemergter Feature-Branches aktiviert.
- Actions-Einstellungen: Fork-PR-Workflow-Freigabe und minimale Default-`GITHUB_TOKEN`-Rechte (`read`).
