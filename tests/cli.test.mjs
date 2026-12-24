import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { installSkill, listTargets, parseCliArgs } from '../lib/installer.mjs';

const REPO_ROOT = resolve(import.meta.dirname, '..');
const CLI_PATH = join(REPO_ROOT, 'bin', 'cli.mjs');

test('SKILL.md und alle referenzierten Dateien existieren', () => {
  const skillDir = join(REPO_ROOT, 'skills', 'project-hardening-loop');
  const skillMd = readFileSync(join(skillDir, 'SKILL.md'), 'utf8');
  assert.match(skillMd, /^---\r?\nname: project-hardening-loop\r?\n/);
  assert.match(skillMd, /\r?\nmetadata:\r?\n\s+version:\s*"\d+\.\d+\.\d+"\r?\n/);

  const requiredRefs = [
    'performance-and-ux.md',
    'code-quality-and-sonarqube.md',
    'security-privacy-and-github.md',
    'reviewer-protocol.md',
    'html-report.md',
  ];
  for (const ref of requiredRefs) {
    assert.equal(existsSync(join(skillDir, 'references', ref)), true, `Referenz fehlt: ${ref}`);
  }
});

test('Claude-Plugin- und Marketplace-Manifeste sind gültiges JSON', () => {
  const plugin = JSON.parse(readFileSync(join(REPO_ROOT, '.claude-plugin', 'plugin.json'), 'utf8'));
  const marketplace = JSON.parse(readFileSync(join(REPO_ROOT, '.claude-plugin', 'marketplace.json'), 'utf8'));
  assert.equal(plugin.name, 'project-hardening-loop');
  assert.equal(marketplace.plugins[0].name, 'project-hardening-loop');
});

test('parseCliArgs verarbeitet Standard-, Multi-Target- und Fehlerfälle', () => {
  assert.deepEqual(parseCliArgs([]).targets, ['agents']);
  assert.deepEqual(parseCliArgs(['-t', 'claude,codex', '-g']).targets, ['claude', 'codex']);
  assert.equal(parseCliArgs(['-t', 'claude', '-g']).global, true);
  assert.throws(() => parseCliArgs(['--unknown-flag']), /Unbekannte Option/);
});

test('installSkill installiert sauber, schützt vor versehentlichem Überschreiben und unterstützt --force', () => {
  const tempRoot = mkdtempSync(join(tmpdir(), 'phl-test-'));
  try {
    const first = installSkill({ targets: ['claude', 'agents'], cwd: tempRoot });
    assert.equal(first.length, 2);
    assert.equal(existsSync(join(tempRoot, '.claude', 'skills', 'project-hardening-loop', 'SKILL.md')), true);
    assert.equal(existsSync(join(tempRoot, '.agents', 'skills', 'project-hardening-loop', 'references', 'html-report.md')), true);

    assert.throws(() => installSkill({ targets: ['claude'], cwd: tempRoot }), /existiert bereits/);

    const updated = installSkill({ targets: ['claude'], cwd: tempRoot, force: true });
    assert.equal(updated[0].overwritten, true);
  } finally {
    rmSync(tempRoot, { recursive: true, force: true });
  }
});

test('CLI --help, --version, --list und --dry-run funktionieren ohne Fehler', () => {
  const helpOut = execFileSync(process.execPath, [CLI_PATH, '--help'], { encoding: 'utf8' });
  assert.match(helpOut, /npx project-hardening-loop/);

  const versionOut = execFileSync(process.execPath, [CLI_PATH, '--version'], { encoding: 'utf8' }).trim();
  assert.match(versionOut, /^\d+\.\d+\.\d+/);

  const listOut = execFileSync(process.execPath, [CLI_PATH, '--list'], { encoding: 'utf8' });
  assert.match(listOut, /claude/);
  assert.match(listOut, /codex/);
  assert.ok(listTargets().length >= 5);

  const dryOut = execFileSync(process.execPath, [CLI_PATH, '--dry-run', '-t', 'agents'], { encoding: 'utf8' });
  assert.match(dryOut, /\[dry-run\]/);
});
