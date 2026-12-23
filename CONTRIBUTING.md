# Mitentwickeln

Gebraucht wird [Node.js](https://nodejs.org/) ab Version 20 (keine externen Laufzeitabhängigkeiten).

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

- **CI** (`.github/workflows/ci.yml`): Tests und CLI-Prüfungen auf Linux, Windows und macOS sowie Secret-Scan bei jedem PR und Push auf `main`.
- **Renovate** aktualisiert gepinnte GitHub-Actions-SHAs monatlich; Sicherheitsupdates kommen sofort.

## Release

Die Versionierung erfolgt automatisch über Git-Tags:

```bash
git tag v1.0.0
git push origin v1.0.0
```

Der Release-Workflow (`.github/workflows/release.yml`) testet, übernimmt die Tag-Version automatisch für das npm-Paket, veröffentlicht mit npm Provenance und erstellt das GitHub Release.
