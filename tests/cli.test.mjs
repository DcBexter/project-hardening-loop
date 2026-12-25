import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs, { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { installSkill, listTargets, parseCliArgs } from '../lib/installer.mjs';

const REPO_ROOT = resolve(import.meta.dirname, '..');
const CLI_PATH = join(REPO_ROOT, 'bin', 'cli.mjs');
const SKILL_NAME = 'project-hardening-loop';

function createSandbox(t) {
  const root = mkdtempSync(join(tmpdir(), 'phl-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const home = join(root, 'home');
  const project = join(root, 'project');
  mkdirSync(home);
  mkdirSync(project);
  const run = (args, { cwd = project, cliPath = CLI_PATH } = {}) => {
    const env = { ...process.env, HOME: home, USERPROFILE: home };
    return spawnSync(process.execPath, [cliPath, ...args], { cwd, env, encoding: 'utf8' });
  };
  return { root, home, project, run };
}

function assertRefused(result, message) {
  assert.equal(result.status, 1, `${result.stdout}${result.stderr}`);
  assert.match(result.stderr, message);
  assert.equal(result.stdout, '');
}

test('SKILL.md und alle referenzierten Dateien existieren', () => {
  const skillDir = join(REPO_ROOT, 'skills', 'project-hardening-loop');
  const skillMd = readFileSync(join(skillDir, 'SKILL.md'), 'utf8');
  assert.match(skillMd, /^---\r?\nname: project-hardening-loop\r?\n/);
  assert.match(skillMd, /\r?\nmetadata:\r?\n\s+version:\s*"\d+\.\d+\.\d+"\r?\n/);

  const links = new Set([...skillMd.matchAll(/\]\(([^)#]+)/g)].map(([, link]) => link).filter((link) => !link.includes('://')));
  assert.ok(links.size > 0, 'SKILL.md verlinkt keine Referenzen');
  for (const link of links) {
    assert.equal(existsSync(join(skillDir, link)), true, `Referenz fehlt: ${link}`);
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

test('CLI lehnt ungültige Ziele, Kombinationen und Werte ab, ohne etwas zu schreiben', (t) => {
  const { project, run } = createSandbox(t);
  const invalidCalls = [
    [['-t', 'all,bogus'], /Unbekanntes Ziel "bogus"/],
    [['-t', 'constructor'], /Unbekanntes Ziel "constructor"/],
    [['-t', ','], /--target erwartet/],
    [['-t'], /--target erwartet/],
    [['-d', 'x', '-t', 'claude'], /nicht mit --target oder --global/],
    [['-d', 'x', '-g'], /nicht mit --target oder --global/],
    [['-d', '--force'], /--dest erwartet/],
    [['-d', '-f'], /--dest erwartet/],
    [['-d'], /--dest erwartet/],
    [['--force=nein'], /--force erwartet keinen Wert/],
    [['claude'], /Unbekannte Option "claude"/],
    [['-h=1'], /Unbekannte Option "-h=1"/],
  ];
  for (const [args, message] of invalidCalls) {
    assertRefused(run(args), message);
  }
  assert.deepEqual(readdirSync(project), []);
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

test('CLI installiert nach --dest und mit --global ins Benutzerverzeichnis', (t) => {
  const { home, project, run } = createSandbox(t);
  assert.equal(run(['--dest', 'eigene']).status, 0);
  assert.equal(existsSync(join(project, 'eigene', SKILL_NAME, 'SKILL.md')), true);

  assert.equal(run(['--global', '-t', 'claude,antigravity']).status, 0);
  assert.equal(existsSync(join(home, '.claude', 'skills', SKILL_NAME, 'SKILL.md')), true);
  assert.equal(existsSync(join(home, '.gemini', 'config', 'skills', SKILL_NAME, 'SKILL.md')), true);
  assert.equal(existsSync(join(project, '.claude')), false);

  const preview = run(['--dest', 'eigene', '--dry-run']);
  assert.equal(preview.status, 0);
  assert.match(preview.stdout, /--force/);
});

test('--force löscht nie die eigene Skill-Quelle', (t) => {
  const { root, run } = createSandbox(t);
  const repo = join(root, SKILL_NAME);
  for (const path of ['bin', 'lib', 'skills', 'package.json']) {
    cpSync(join(REPO_ROOT, path), join(repo, path), { recursive: true });
  }
  mkdirSync(join(repo, '.claude'));
  symlinkSync(join(repo, 'skills'), join(repo, '.claude', 'skills'), 'junction');
  symlinkSync(join(repo, 'skills', SKILL_NAME, 'references'), join(repo, 'verknuepft'), 'junction');

  const selfTargets = [
    ['-d', 'skills'],
    ['-t', 'claude'],
    ['-d', join('skills', SKILL_NAME, 'neu')],
    ['-d', 'verknuepft'],
    ['-d', '..'],
  ];
  // Zweiter echter Pfad derselben Quelle; die Freigabe gibt es nur unter Windows mit Adminrechten.
  const share = join(repo, 'skills').replace(/^(\w):/, String.raw`\\localhost\$1$`);
  if (process.platform === 'win32' && existsSync(share)) {
    selfTargets.push(['-d', share]);
  }
  for (const args of selfTargets) {
    assertRefused(run([...args, '-f'], { cwd: repo, cliPath: join(repo, 'bin', 'cli.mjs') }), /Skill-Quelle/);
    assert.equal(existsSync(join(repo, 'skills', SKILL_NAME, 'SKILL.md')), true, args.join(' '));
  }
});

test('--force ersetzt nur diesen Skill und löscht nicht durch Verknüpfungen', (t) => {
  const { project, run } = createSandbox(t);
  const foreignFile = join(project, 'ordner', SKILL_NAME, 'notizen.txt');
  mkdirSync(join(project, 'ordner', SKILL_NAME), { recursive: true });
  writeFileSync(foreignFile, 'fremd');
  assertRefused(run(['-d', 'ordner', '-f']), /keine Installation/);
  assert.equal(existsSync(foreignFile), true);

  mkdirSync(join(project, 'datei'));
  writeFileSync(join(project, 'datei', SKILL_NAME), 'fremd');
  assertRefused(run(['-d', 'datei', '-f']), /keine Installation/);
  assert.equal(readFileSync(join(project, 'datei', SKILL_NAME), 'utf8'), 'fremd');

  const otherSkill = join(project, 'anderer', SKILL_NAME, 'SKILL.md');
  mkdirSync(join(project, 'anderer', SKILL_NAME), { recursive: true });
  writeFileSync(otherSkill, `---\nname: other\n---\nname: ${SKILL_NAME}\n`);
  assertRefused(run(['-d', 'anderer', '-f']), /keine Installation/);
  assert.match(readFileSync(otherSkill, 'utf8'), /name: other/);

  writeFileSync(otherSkill, `\uFEFF---\nname: ${SKILL_NAME}\n---\n`);
  mkdirSync(join(project, 'leer', SKILL_NAME), { recursive: true });
  for (const dest of ['anderer', 'leer']) {
    assert.equal(run(['-d', dest, '-f']).status, 0, dest);
    assert.equal(existsSync(join(project, dest, SKILL_NAME, 'references')), true);
  }

  const linkTarget = join(project, 'original', SKILL_NAME);
  const link = join(project, 'verknuepft', SKILL_NAME);
  assert.equal(run(['-d', 'original']).status, 0);
  mkdirSync(join(project, 'verknuepft'));
  symlinkSync(linkTarget, link, 'junction');
  const replaced = run(['-d', 'verknuepft', '-f']);
  assert.equal(replaced.status, 0, replaced.stderr);
  assert.match(replaced.stdout, /Verknüpfung/);
  assert.equal(lstatSync(link).isSymbolicLink(), false);
  assert.equal(existsSync(join(linkTarget, 'SKILL.md')), true);
});

test('Bei mehreren Zielen verhindert ein Konflikt jede Installation', (t) => {
  const { project, run } = createSandbox(t);
  assert.equal(run(['-t', 'agents']).status, 0);
  assertRefused(run(['-t', 'claude,agents']), /existiert bereits/);
  writeFileSync(join(project, '.cursor'), '');
  assertRefused(run(['-t', 'claude,cursor']), /Kein Verzeichnis|ENOTDIR/);
  assert.equal(existsSync(join(project, '.claude')), false);
});

test('Hängende Verknüpfung am Ziel wird gemeldet und mit --force ersetzt', (t) => {
  const { project, run } = createSandbox(t);
  const link = join(project, 'x', SKILL_NAME);
  mkdirSync(join(project, 'x'));
  symlinkSync(join(project, 'fehlt'), link, 'junction');
  assertRefused(run(['-d', 'x']), /existiert bereits/);
  assert.equal(run(['-d', 'x', '-f']).status, 0);
  assert.equal(lstatSync(link).isSymbolicLink(), false);
  assert.equal(existsSync(join(link, 'SKILL.md')), true);
});

test('Scheitert das Ersetzen, bleibt eine gültige Installation erhalten', (t) => {
  const failure = () => {
    throw Object.assign(new Error('ENOSPC: simuliert'), { code: 'ENOSPC' });
  };
  const partialCopy = (source, destination) => {
    mkdirSync(destination);
    failure();
  };
  // Installiert die alte Fassung, lässt fs[method] ab dem Aufruf firstFailure scheitern und ersetzt sie.
  const replaceWithFailure = (method, implementation, firstFailure, lastFailure, targets = ['claude']) => {
    const { project: cwd } = createSandbox(t);
    const skillsDir = join(cwd, '.claude', 'skills');
    installSkill({ targets, cwd });
    writeFileSync(join(skillsDir, SKILL_NAME, 'alt.txt'), '');
    const { mock } = t.mock.method(fs, method);
    for (let call = firstFailure; call <= lastFailure; call += 1) {
      mock.mockImplementationOnce(implementation, call);
    }
    syncBuiltinESMExports();
    const outcome = {};
    try {
      [outcome.result] = installSkill({ targets, cwd, force: true });
    } catch (error) {
      outcome.message = error.message;
    } finally {
      mock.restore();
      syncBuiltinESMExports();
    }
    const isOld = existsSync(join(skillsDir, SKILL_NAME, 'alt.txt'));
    const isComplete = existsSync(join(skillsDir, SKILL_NAME, 'references', 'html-report.md'));
    const leftovers = readdirSync(skillsDir).filter((name) => name !== SKILL_NAME);
    return { ...outcome, skillsDir, isOld, isComplete, leftovers };
  };

  const copyFailed = replaceWithFailure('cpSync', partialCopy, 1, 1, ['agents', 'claude']);
  assert.match(copyFailed.message, /\.claude.* nicht möglich\. Bereits geschrieben: .*\.agents.*ENOSPC/);
  assert.deepEqual([copyFailed.isOld, copyFailed.isComplete, copyFailed.leftovers], [true, true, []]);

  const swapFailed = replaceWithFailure('renameSync', failure, 1, 1);
  assert.match(swapFailed.message, /ENOSPC/);
  assert.deepEqual([swapFailed.isOld, swapFailed.isComplete, swapFailed.leftovers], [true, true, []]);

  const rollbackFailed = replaceWithFailure('renameSync', failure, 1, 2);
  const [, keptAt] = /Die alte Installation liegt noch in (.+)$/.exec(rollbackFailed.message);
  assert.equal(existsSync(join(keptAt, 'alt.txt')), true);

  const cleanupFailed = replaceWithFailure('rmSync', failure, 0, 0);
  assert.deepEqual([cleanupFailed.isOld, cleanupFailed.isComplete], [false, true]);
  assert.equal(cleanupFailed.result.leftover, join(cleanupFailed.skillsDir, cleanupFailed.leftovers[0]));
  // Harnesse laden <skills>/*/SKILL.md; dort darf der Rest nicht auftauchen.
  assert.equal(cleanupFailed.leftovers.some((name) => existsSync(join(cleanupFailed.skillsDir, name, 'SKILL.md'))), false);
});
