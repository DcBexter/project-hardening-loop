# Mitentwickeln

Gebraucht wird [Node.js](https://nodejs.org/) ab Version 22 (keine externen Laufzeitabhängigkeiten).

```bash
npm test                                    # Tests ausführen
node bin/cli.mjs --help                     # CLI-Hilfe prüfen
node bin/cli.mjs --target agents --dry-run  # Probelauf der Installation
```

## Struktur

- `skills/project-hardening-loop/` — Der eigentliche Skill (`SKILL.md` + `references/`), Single Source of Truth für alle Harnesses.
- `.claude-plugin/` — Manifeste für den Claude-Code-Plugin-Marktplatz.
- `lib/installer.mjs` & `bin/cli.mjs` — Zero-Dependency-Installer für `npx project-hardening-loop`.
- `tests/` — Tests mit dem eingebauten Node-Test-Runner (`node --test`).

## Prüfungen

- **Tests** laufen in der Pipeline genau einmal: im Release-Workflow direkt vor dem Veröffentlichen (Linux, Node 24). PRs und Pushes auf `main` starten keine Pipeline, deshalb vorher lokal `npm test` ausführen.
- **CodeQL** (`.github/workflows/codeql.yml`) prüft wöchentlich JavaScript und Workflows.
- **Secrets** blockiert GitHub beim Push nur, wenn sie einem bekannten Anbieter-Muster entsprechen (Push Protection). Passwörter, private Schlüssel und eigene Tokens rutschen durch, deshalb die neuen Commits samt Merges und Commit-Texten vor dem Push selbst prüfen, z. B. mit `gitleaks git --redact --log-opts="origin/main..HEAD --remerge-diff --no-color"` und `git log origin/main..HEAD --format=%B | gitleaks stdin --redact`.
- **Renovate** aktualisiert gepinnte GitHub-Actions-SHAs wöchentlich, auch bei Sicherheitsupdates: Für SHA-gepinnte Actions erzeugt GitHub keine Alerts, die Renovate vorziehen könnte. Alle Updates werden automatisch gemergt, auch Major-Versionen.

## Release

Die Versionierung erfolgt automatisch über Git-Tags auf `main`. Vorher im Pull Request den Abschnitt `Unreleased` in `CHANGELOG.md` auf die neue Version umstellen, das macht der Workflow nicht.

```bash
git switch main
git pull --ff-only
git tag vX.Y.Z
git push origin vX.Y.Z
```

Der Release-Workflow (`.github/workflows/release.yml`) bricht ab, wenn der getaggte Commit nicht auf `main` liegt. Sonst übernimmt er die Tag-Version für das npm-Paket und `metadata.version` in `SKILL.md`, testet, veröffentlicht mit npm Provenance und erstellt das GitHub Release. Schlägt er aus einem anderen Grund fehl, lässt er sich gefahrlos erneut starten. `v*`-Tags lassen sich nicht verschieben oder löschen: Nach einem falschen Tag die nächste Version nehmen.

Die Manifeste in `.claude-plugin/` enthalten bewusst keine `version`: Claude Code nimmt dann den Commit-SHA, sodass Plugin-Nutzer jeden Commit auf `main` als Update erhalten.
