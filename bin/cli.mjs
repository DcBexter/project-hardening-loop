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
    '  -d, --dest <pfad>    Benutzerdefiniertes Skills-Zielverzeichnis (nicht mit -t oder -g kombinierbar)',
    '  -f, --force          Bestehende Installation dieses Skills samt eigener Dateien darin ersetzen',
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

function describeResult({ destination, overwritten, isLink, leftover }, { dryRun, force }) {
  const notes = [];
  if (dryRun && overwritten) {
    notes.push(force ? 'würde ersetzt' : 'existiert bereits, Installation nur mit --force');
  }
  if (isLink) {
    notes.push('ersetzt Verknüpfung durch Kopie');
  }
  if (leftover) {
    notes.push(`alte Fassung nicht löschbar, bitte selbst entfernen: ${leftover}`);
  }
  const status = overwritten ? '[aktualisiert]' : '[installiert]';
  const suffix = notes.length > 0 ? ` (${notes.join('; ')})` : '';
  return `${dryRun ? '[dry-run]' : status} ${destination}${suffix}`;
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
      process.stdout.write(`${describeResult(result, options)}\n`);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Fehler: ${message}\n`);
    process.exitCode = 1;
  }
}

main();
