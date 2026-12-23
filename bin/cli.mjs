#!/usr/bin/env node
import { getPackageVersion, installSkill, listTargets, parseCliArgs } from '../lib/installer.mjs';

function printHelp() {
  const lines = [
    'project-hardening-loop — Installiert den Project-Hardening-Loop Agent Skill',
    '',
    'Verwendung:',
    '  npx project-hardening-loop [Optionen]',
    '',
    'Optionen:',
    '  -t, --target <name>  Ziel-Harness: agents (Standard), claude, codex, cursor, antigravity, all',
    '                       Mehrere Ziele kommagetrennt: --target claude,codex',
    '  -g, --global         Im Benutzerverzeichnis installieren statt im aktuellen Projekt',
    '  -d, --dest <pfad>    Benutzerdefiniertes Skills-Zielverzeichnis',
    '  -f, --force          Bestehende Installation überschreiben',
    '      --dry-run        Nur Zielpfade anzeigen, nichts schreiben',
    '  -l, --list           Alle unterstützten Ziele und Pfade anzeigen',
    '  -v, --version        Version anzeigen',
    '  -h, --help           Diese Hilfe anzeigen',
    '',
    'Beispiele:',
    '  npx project-hardening-loop                     # Projekt-lokal (.agents/skills/)',
    '  npx project-hardening-loop --global            # Global (~/.agents/skills/)',
    '  npx project-hardening-loop -t claude,codex -g  # Global für Claude Code & Codex',
  ];
  process.stdout.write(`${lines.join('\n')}\n`);
}

function main() {
  try {
    const options = parseCliArgs(process.argv.slice(2));

    if (options.help) {
      printHelp();
      return;
    }
    if (options.version) {
      process.stdout.write(`${getPackageVersion()}\n`);
      return;
    }
    if (options.list) {
      for (const target of listTargets()) {
        process.stdout.write(`${target.name.padEnd(13)} ${target.label}\n`);
        process.stdout.write(`              Projekt: ${target.projectPath} | Global: ${target.globalPath}\n`);
      }
      return;
    }

    const results = installSkill(options);
    for (const result of results) {
      const prefix = result.dryRun ? '[dry-run]' : result.overwritten ? '[aktualisiert]' : '[installiert]';
      process.stdout.write(`${prefix} ${result.destination}\n`);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Fehler: ${message}\n`);
    process.exitCode = 1;
  }
}

main();
