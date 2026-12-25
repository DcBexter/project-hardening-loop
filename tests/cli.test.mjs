import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs, { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import os, { tmpdir, userInfo } from 'node:os';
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

test('Claude-Plugin- und Marketplace-Manifeste sind gültig und ohne feste Version', () => {
  const [plugin, marketplace] = ['plugin.json', 'marketplace.json'].map((file) => (
    JSON.parse(readFileSync(join(REPO_ROOT, '.claude-plugin', file), 'utf8'))
  ));
  for (const manifest of [plugin, marketplace.plugins[0]]) {
    assert.equal(manifest.name, SKILL_NAME);
    // Claude Code vergleicht eine feste Version statt des Commits: Plugin-Nutzer sähen keine Updates mehr.
    assert.equal(Object.hasOwn(manifest, 'version'), false);
  }
});

test('parseCliArgs verarbeitet Standard und mehrere Ziele', () => {
  assert.deepEqual(parseCliArgs([]).targets, ['agents']);
  assert.deepEqual(parseCliArgs(['-t', 'claude,codex', '-g']).targets, ['claude', 'codex']);
  assert.equal(parseCliArgs(['-t', 'claude', '-g']).global, true);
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
    [['-t', 'claude', 'codex'], /Unerwartetes Argument "codex".*Komma.*-t claude,codex/],
    [['--', '-t', 'claude'], /Unerwartetes Argument "--"/],
    [['--unknown-flag'], /Unbekannte Option "--unknown-flag"/],
    [['-h=1'], /Unbekannte Option "-h=1"/],
  ];
  for (const [args, message] of invalidCalls) {
    assertRefused(run(args), message);
  }
  assert.deepEqual(readdirSync(project), []);
});

test('installSkill installiert sauber, schützt vor versehentlichem Überschreiben und unterstützt --force', (t) => {
  const { project: cwd } = createSandbox(t);
  const first = installSkill({ targets: ['claude', 'agents'], cwd });
  assert.equal(first.length, 2);
  assert.equal(existsSync(join(cwd, '.claude', 'skills', SKILL_NAME, 'SKILL.md')), true);
  assert.equal(existsSync(join(cwd, '.agents', 'skills', SKILL_NAME, 'references', 'html-report.md')), true);

  assert.throws(() => installSkill({ targets: ['claude'], cwd }), /existiert bereits/);

  const updated = installSkill({ targets: ['claude'], cwd, force: true });
  assert.equal(updated[0].overwritten, true);
});

test('--help und --list passen in 80 Spalten, --version nennt die Paketversion', (t) => {
  const { run } = createSandbox(t);
  const help = run(['--help']).stdout;
  const list = run(['--list']).stdout;
  for (const line of `${help}${list}`.split('\n')) {
    assert.ok(line.length <= 80, `${line.length} Zeichen: ${line}`);
  }
  for (const option of ['--target', '--global', '--dest', '--force', '--dry-run', '--list', '--version', '--help']) {
    assert.ok(help.includes(option), option);
  }
  for (const { name, projectPath, globalPath } of listTargets()) {
    assert.ok(help.includes(name), name);
    assert.ok([name, projectPath, globalPath].every((text) => list.includes(text)), name);
  }
  const { version } = JSON.parse(readFileSync(join(REPO_ROOT, 'package.json'), 'utf8'));
  assert.equal(run(['--version']).stdout, `${version}\n`);
});

test('Ohne Claude Code als Ziel nennt die Ausgabe den Weg dorthin', (t) => {
  const { home, project, run } = createSandbox(t);
  assert.match(run(['--dry-run']).stdout, /Claude Code liest \.agents\/skills nicht.*\n.* -t claude\n$/);
  assert.match(run(['--dry-run', '-g']).stdout, / -t claude -g\n$/);
  for (const args of [['-t', 'agents,claude'], ['-t', 'all'], ['-t', 'codex'], ['-d', 'x']]) {
    assert.doesNotMatch(run(['--dry-run', ...args]).stdout, /Hinweis/, args.join(' '));
  }
  assert.deepEqual(readdirSync(project), []);

  for (const [scope, base] of [[[], project], [['-g'], home]]) {
    mkdirSync(join(base, '.claude', 'skills', 'anderer-skill'), { recursive: true });
    assert.match(run(['--dry-run', ...scope]).stdout, /Hinweis/, `Nur ein anderer Claude-Skill da ${scope}`);
    assert.equal(run(['-t', 'claude', ...scope]).status, 0);
    assert.doesNotMatch(run(['--dry-run', ...scope]).stdout, /Hinweis/, `Claude schon installiert ${scope}`);
  }
});

test('Ohne HOME nutzt --global das Benutzerkonto oder bricht ab, die Projektinstallation geht immer', (t) => {
  const expected = join(userInfo().homedir, '.agents', 'skills', SKILL_NAME);
  const fail = () => { throw new Error('uv_os_homedir returned ENOENT'); };
  t.after(() => {
    t.mock.restoreAll();
    syncBuiltinESMExports();
  });
  for (const homedir of [() => '', fail]) {
    t.mock.method(os, 'homedir', homedir);
    syncBuiltinESMExports();
    assert.equal(installSkill({ global: true, dryRun: true })[0].destination, expected);
  }
  t.mock.method(os, 'userInfo', fail);
  syncBuiltinESMExports();
  assert.throws(() => installSkill({ global: true, dryRun: true }), /^Error: Benutzerverzeichnis nicht gefunden\. Setze HOME/);
  assert.equal(installSkill({ dryRun: true, cwd: REPO_ROOT }).length, 1);
});

test('CLI installiert nach --dest und mit --global ins Benutzerverzeichnis', (t) => {
  const { home, project, run } = createSandbox(t);
  assert.equal(run(['--dest', 'eigene']).status, 0);
  assert.equal(existsSync(join(project, 'eigene', SKILL_NAME, 'SKILL.md')), true);

  assert.equal(run(['--global', '-t', 'claude,codex,antigravity']).status, 0);
  assert.equal(existsSync(join(home, '.claude', 'skills', SKILL_NAME, 'SKILL.md')), true);
  assert.equal(existsSync(join(home, '.agents', 'skills', SKILL_NAME, 'SKILL.md')), true);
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

test('Scheitert das Ersetzen, bleibt eine gültige Installation erhalten', async (t) => {
  // Wie ein echter Abbruch: halb kopierter bzw. halb gelöschter Ordner.
  const sideEffects = {
    renameSync: () => {},
    cpSync: (source, destination) => {
      mkdirSync(destination, { recursive: true });
      writeFileSync(join(destination, 'SKILL.md'), 'halb');
    },
    rmSync: (path) => {
      if (existsSync(join(path, 'SKILL.md'))) {
        unlinkSync(join(path, 'SKILL.md'));
      }
    },
  };
  const isComplete = (directory) => ['SKILL.md', join('references', 'html-report.md')].every((file) => (
    existsSync(join(directory, file))
    && readFileSync(join(directory, file), 'utf8') === readFileSync(join(REPO_ROOT, 'skills', SKILL_NAME, file), 'utf8')
  ));

  // failures: { fs-Methode: { Nummer des Aufrufs ab 0: Fehlercode } }; expected: welche Fassung danach wo liegt.
  const cases = [
    ['Kopie der neuen Fassung', { cpSync: { 1: 'ENOSPC' } }, 'alt', ['agents', 'claude']],
    ['Beiseitelegen', { renameSync: { 0: 'EPERM' } }, 'alt'],
    ['Einsetzen', { renameSync: { 1: 'EPERM' } }, 'alt'],
    ['Einsetzen und Zurückbenennen', { renameSync: { 1: 'EPERM', 2: 'EPERM' } }, 'alt'],
    ['Einsetzen und Zurückrollen', { renameSync: { 1: 'EPERM', 2: 'EPERM' }, cpSync: { 1: 'ENOSPC' } }, 'alt im Arbeitsordner'],
    ['Aufräumen', { rmSync: { 0: 'EACCES' } }, 'neu mit Rest'],
    ['EXDEV', { renameSync: { 0: 'EXDEV' } }, 'neu'],
    ['EXDEV, Kopie der alten Fassung', { renameSync: { 0: 'EXDEV' }, cpSync: { 1: 'ENOSPC' } }, 'alt'],
    ['EXDEV, Umbenennen der Kopie', { renameSync: { 0: 'EXDEV', 1: 'EPERM' } }, 'alt'],
    ['EXDEV, Löschen der alten Fassung', { renameSync: { 0: 'EXDEV' }, rmSync: { 0: 'EACCES' } }, 'alt'],
    ['EXDEV, Einsetzen', { renameSync: { 0: 'EXDEV', 2: 'EPERM' } }, 'alt'],
    ['EXDEV, auch beim Zurückbenennen', { renameSync: { 0: 'EXDEV', 2: 'EPERM', 3: 'EXDEV' } }, 'alt'],
    ['EXDEV, Zurückrollen', { renameSync: { 0: 'EXDEV', 2: 'EPERM', 3: 'EXDEV' }, cpSync: { 2: 'ENOSPC' } }, 'alt im Arbeitsordner'],
  ];
  for (const [name, failures, expected, targets = ['claude']] of cases) {
    await t.test(name, (t) => {
      const { project: cwd } = createSandbox(t);
      const skillsDir = join(cwd, '.claude', 'skills');
      const destination = join(skillsDir, SKILL_NAME);
      installSkill({ targets, cwd });
      writeFileSync(join(destination, 'alt.txt'), '');

      const mocks = Object.entries(failures).map(([method, codes]) => {
        const { mock } = t.mock.method(fs, method);
        for (const [call, code] of Object.entries(codes)) {
          mock.mockImplementationOnce((...args) => {
            sideEffects[method](...args);
            throw Object.assign(new Error(`${code}: simuliert`), { code, syscall: method.replace('Sync', '') });
          }, Number(call));
        }
        return mock;
      });
      syncBuiltinESMExports();
      let result;
      let message = '';
      try {
        result = installSkill({ targets, cwd, force: true }).at(-1);
      } catch (error) {
        message = error.message;
      } finally {
        mocks.forEach((mock) => mock.restore());
        syncBuiltinESMExports();
      }

      const leftovers = readdirSync(skillsDir).filter((entry) => entry !== SKILL_NAME);
      const keptAt = / liegt noch in (.+)$/.exec(message)?.[1];
      assert.equal(message === '', expected.startsWith('neu'), message);
      assert.equal(isComplete(keptAt ?? destination), true);
      assert.equal(existsSync(join(keptAt ?? destination, 'alt.txt')), expected.startsWith('alt'));
      assert.equal(Boolean(keptAt), expected === 'alt im Arbeitsordner', message);
      assert.equal(leftovers.length, expected.includes(' ') ? 1 : 0);
      if (expected === 'neu mit Rest') {
        assert.equal(result.leftover, join(skillsDir, leftovers[0]));
      }
      // Harnesse laden <skills>/*/SKILL.md; dort darf kein Rest auftauchen.
      assert.equal(leftovers.some((entry) => existsSync(join(skillsDir, entry, 'SKILL.md'))), false);
      if (targets.length > 1) {
        assert.match(message, /\.claude.* nicht möglich\. Bereits geschrieben: .*\.agents.* Prüfe Pfad.*--dest.* Ursache: ENOSPC: simuliert/);
      }
      if (['Beiseitelegen', 'Einsetzen'].includes(name)) {
        assert.match(message, /anderen Programm geöffnet\? Schließe es .* Ursache: EPERM: simuliert/);
      }
    });
  }
});
