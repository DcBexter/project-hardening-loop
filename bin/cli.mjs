#!/usr/bin/env node
import { existsSync } from 'node:fs';
import { basename, join } from 'node:path';
import { getPackageVersion, installSkill, listTargets, parseCliArgs } from '../lib/installer.mjs';

function printHelp() {
  const lines = [
    'project-hardening-loop — Installiert den Project-Hardening-Loop Agent Skill',
    '',
    'Verwendung:',
    '  npx project-hardening-loop [Optionen]',
    '',
    'Optionen:',
    '  -t, --target <name>  Ziel: agents (Standard), claude, codex, cursor,',
    '                       antigravity oder all; mehrere mit Komma trennen',
    '  -g, --global         Im Benutzerverzeichnis statt im Projekt installieren',
    '  -d, --dest <pfad>    Eigenes Skills-Verzeichnis (nicht mit -t oder -g)',
    '  -f, --force          Bestehende Installation dieses Skills ersetzen, auch',
    '                       eigene Dateien darin',
    '      --dry-run        Nur Zielpfade anzeigen, nichts schreiben',
    '  -l, --list           Alle Ziele mit Tools und Pfaden anzeigen',
    '  -v, --version        Version anzeigen',
    '  -h, --help           Diese Hilfe anzeigen',
    '',
    'Beispiele:',
    '  npx project-hardening-loop                     # Projekt (.agents/skills/)',
    '  npx project-hardening-loop --global            # Global (~/.agents/skills/)',
    '  npx project-hardening-loop -t claude           # Projekt für Claude Code',
    '  npx project-hardening-loop -t claude,codex -g  # Global für beide',
    '',
    'Den Standard .agents/skills lesen Codex, Cursor und Antigravity, Claude Code',
    'nicht. Für Claude Code: -t claude',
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

function isMissingClaude({ targets }, results) {
  return targets.includes('agents') && !targets.some((target) => ['claude', 'all'].includes(target))
    && !results.some(({ destination }) => existsSync(join(destination, '../../../.claude/skills', basename(destination))));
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
        process.stdout.write(`              Projekt: ${target.projectPath}\n`);
        process.stdout.write(`              Global:  ${target.globalPath}\n`);
      }
      return;
    }

    const results = installSkill(options);
    for (const result of results) {
      process.stdout.write(`${describeResult(result, options)}\n`);
    }
    if (isMissingClaude(options, results)) {
      process.stdout.write('Hinweis: Claude Code liest .agents/skills nicht. Dafür zusätzlich:\n');
      process.stdout.write(`  npx project-hardening-loop -t claude${options.global ? ' -g' : ''}\n`);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Fehler: ${message}\n`);
    process.exitCode = 1;
  }
}

main();
