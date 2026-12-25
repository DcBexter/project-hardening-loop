import {
  chmodSync, cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync,
  readFileSync, realpathSync, renameSync, rmSync, statSync,
} from 'node:fs';
import { homedir, userInfo } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const SKILL_NAME = 'project-hardening-loop';
const PACKAGE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE_SKILL_DIR = join(PACKAGE_ROOT, 'skills', SKILL_NAME);

const TARGET_RELATIVE_DIRS = Object.freeze({
  agents: { project: '.agents/skills', global: '.agents/skills', label: 'Standard: Codex, Cursor, Antigravity (nicht Claude Code)' },
  antigravity: { project: '.agents/skills', global: '.gemini/config/skills', label: 'Google Antigravity' },
  claude: { project: '.claude/skills', global: '.claude/skills', label: 'Claude Code' },
  codex: { project: '.agents/skills', global: '.agents/skills', label: 'OpenAI Codex CLI' },
  cursor: { project: '.cursor/skills', global: '.cursor/skills', label: 'Cursor' },
});

const CLI_OPTIONS = Object.freeze({
  target: { type: 'string', short: 't', multiple: true },
  global: { type: 'boolean', short: 'g' },
  dest: { type: 'string', short: 'd' },
  force: { type: 'boolean', short: 'f' },
  'dry-run': { type: 'boolean' },
  list: { type: 'boolean', short: 'l' },
  version: { type: 'boolean', short: 'v' },
  help: { type: 'boolean', short: 'h' },
});

const EXPECTED_VALUES = Object.freeze({
  target: 'einen Wert (z. B. agents, claude, codex, cursor, antigravity, all)',
  dest: 'einen Verzeichnispfad (beginnt er mit - oder =, dann als ./-name)',
});

export function getPackageVersion() {
  const packageJsonPath = join(PACKAGE_ROOT, 'package.json');
  const parsed = JSON.parse(readFileSync(packageJsonPath, 'utf8'));
  return parsed.version;
}

export function listTargets() {
  return Object.entries(TARGET_RELATIVE_DIRS).map(([name, config]) => ({
    name,
    projectPath: join(config.project, SKILL_NAME),
    globalPath: join('~', config.global, SKILL_NAME),
    label: config.label,
  }));
}

function findHomeDir() {
  for (const lookUp of [homedir, () => userInfo().homedir]) {
    try {
      const home = lookUp();
      if (home) { // HOME="" hieße sonst: aktuelles Verzeichnis
        return home;
      }
    } catch {
      // Ohne passwd-Eintrag (Container) oder mit leerem USERPROFILE wirft Node statt '' zu liefern.
    }
  }
  throw new Error('Benutzerverzeichnis nicht gefunden. Setze HOME (Windows: USERPROFILE) oder nutze --dest statt --global.');
}

function resolveDestinations({ targets, global, destDir, cwd }) {
  if (destDir) {
    if (global || targets.length > 0) {
      throw new Error('Option --dest lässt sich nicht mit --target oder --global kombinieren.');
    }
    return [resolve(cwd, destDir, SKILL_NAME)];
  }
  const validTargets = Object.keys(TARGET_RELATIVE_DIRS);
  const unknownTarget = targets.find((target) => target !== 'all' && !validTargets.includes(target));
  if (unknownTarget !== undefined) {
    throw new Error(`Unbekanntes Ziel "${unknownTarget}". Gültige Ziele: ${validTargets.join(', ')}, all`);
  }
  const selectedTargets = targets.includes('all') ? validTargets : targets;
  const root = global ? findHomeDir() : cwd;
  const destinations = selectedTargets.map((target) => (
    resolve(root, TARGET_RELATIVE_DIRS[target][global ? 'global' : 'project'], SKILL_NAME)
  ));
  return [...new Set(destinations)];
}

function assertValidArgument({ kind, name, value }, argument) {
  if (kind !== 'option') {
    throw new Error(`Unerwartetes Argument "${argument}". Mehrere Ziele mit Komma trennen: -t claude,codex`);
  }
  if (!Object.hasOwn(CLI_OPTIONS, name)) {
    throw new Error(`Unbekannte Option "${argument}". Nutze --help für alle Optionen.`);
  }
  if (CLI_OPTIONS[name].type === 'boolean') {
    if (value !== undefined) {
      throw new Error(`Option --${name} erwartet keinen Wert.`);
    }
  } else if (/^[\s,]*(?:$|[-=])/.test(value ?? '')) {
    throw new Error(`Option --${name} erwartet ${EXPECTED_VALUES[name]}.`);
  }
}

export function parseCliArgs(argv) {
  // strict: false, weil parseArgs sonst englische Fehler wirft; assertValidArgument prüft stattdessen.
  const { values, tokens } = parseArgs({ args: argv, options: CLI_OPTIONS, strict: false, tokens: true });
  tokens.forEach((token) => assertValidArgument(token, argv[token.index]));

  const defaultTargets = values.dest ? [] : ['agents'];
  return {
    targets: values.target?.flatMap((value) => value.split(',')).map((item) => item.trim()).filter(Boolean) ?? defaultTargets,
    global: values.global ?? false,
    destDir: values.dest ?? null,
    dryRun: values['dry-run'] ?? false,
    force: values.force ?? false,
    help: values.help ?? false,
    version: values.version ?? false,
    list: values.list ?? false,
  };
}

function isPresent(path) {
  return Boolean(lstatSync(path, { throwIfNoEntry: false })); // anders als existsSync auch bei hängendem Link
}

function succeeds(action) {
  try {
    action();
    return true;
  } catch {
    return false;
  }
}

// Vergleicht Datei-IDs statt Pfade: Über Freigaben und Mounts hat derselbe Ordner mehrere echte Pfade.
function isSameDirectory(first, second) {
  try {
    const [a, b] = [first, second].map((path) => statSync(path, { bigint: true }));
    return a.ino !== 0n && a.ino === b.ino && a.dev === b.dev;
  } catch {
    return false; // Ein Elternordner ohne Leserecht darf die Installation nicht verhindern.
  }
}

function isSameOrInside(path, directory) {
  const parent = dirname(path);
  return isSameDirectory(path, directory) || (parent !== path && isSameOrInside(parent, directory));
}

function resolveNearestDirectory(path) {
  const parent = dirname(path);
  if (parent !== path && !isPresent(path)) {
    return resolveNearestDirectory(parent);
  }
  if (!statSync(path).isDirectory()) {
    throw new Error(`Kein Verzeichnis: ${path}. Dort kann kein Skill installiert werden.`);
  }
  return realpathSync.native(path);
}

function isReplaceable(directory) {
  try {
    if (readdirSync(directory).length === 0) {
      return true;
    }
    const [, frontmatter] = readFileSync(join(directory, 'SKILL.md'), 'utf8').split(/^\uFEFF?---\r?$/m);
    return frontmatter.split(/\r?\n/).includes(`name: ${SKILL_NAME}`);
  } catch {
    return false;
  }
}

function inspectDestination(destination) {
  const overwritten = isPresent(destination);
  const isLink = overwritten && lstatSync(destination).isSymbolicLink();
  const hasContent = isLink ? existsSync(destination) : overwritten; // false auch bei hängendem Link

  const nearestDirectory = hasContent ? realpathSync.native(destination) : resolveNearestDirectory(dirname(destination));
  if (isSameOrInside(nearestDirectory, SOURCE_SKILL_DIR) || (hasContent && isSameOrInside(SOURCE_SKILL_DIR, destination))) {
    throw new Error(`Ziel überschneidet sich mit der Skill-Quelle ${SOURCE_SKILL_DIR}: ${destination}. Wähle ein anderes Ziel.`);
  }
  if (hasContent && !isReplaceable(destination)) {
    throw new Error(`Ziel existiert bereits, ist aber keine Installation von ${SKILL_NAME}: ${destination}. Auch --force ersetzt es nicht; verschiebe oder lösche es selbst.`);
  }
  return { destination, overwritten, isLink };
}

function copyInstall(source, destination) {
  cpSync(source, destination, { recursive: true, verbatimSymlinks: true });
}

function moveAside(destination, previous) {
  try {
    renameSync(destination, previous);
  } catch (error) {
    if (error.code !== 'EXDEV') {
      throw error;
    }
    // overlayfs kann Ordner aus einer tieferen Image-Schicht nicht umbenennen. previous entsteht erst
    // nach vollständiger Kopie, damit das Zurückrollen nie eine halbe Kopie einspielt.
    copyInstall(destination, `${previous}-kopie`);
    renameSync(`${previous}-kopie`, previous);
    rmSync(destination, { recursive: true, force: true });
  }
}

// Erst vollständig kopieren, dann tauschen: Bei jedem Fehler bleibt die alte Installation erhalten.
// Der Arbeitsordner ist versteckt und verschachtelt, damit kein Harness Reste als zweiten Skill lädt.
function writeSkill(destination) {
  mkdirSync(dirname(destination), { recursive: true });
  const workDir = mkdtempSync(join(dirname(destination), `.${SKILL_NAME}-`));
  const staged = join(workDir, 'neu');
  const previous = join(workDir, 'alt');
  try {
    cpSync(SOURCE_SKILL_DIR, staged, { recursive: true });
    chmodSync(staged, statSync(staged).mode | 0o200); // Ohne Schreibrecht (Quelle nur lesbar) scheitert rename.
    if (isPresent(destination)) {
      moveAside(destination, previous);
    }
    renameSync(staged, destination);
  } catch (error) {
    const isOldInPlace = !isPresent(previous)
      || succeeds(() => renameSync(previous, destination))
      || succeeds(() => copyInstall(previous, destination));
    if (!isOldInPlace) {
      error.message += `. Die alte Installation liegt noch in ${previous}`;
    }
    succeeds(() => rmSync(isOldInPlace ? workDir : staged, { recursive: true, force: true }));
    throw error;
  }
  return succeeds(() => rmSync(workDir, { recursive: true, force: true })) ? null : workDir;
}

function explainFileSystemError(destination, written, action) {
  try {
    return action();
  } catch (cause) {
    if (!cause.code) {
      throw cause;
    }
    const alreadyWritten = written.length > 0 ? ` Bereits geschrieben: ${written.join(', ')}.` : '';
    const hint = cause.syscall === 'rename' && ['EPERM', 'EBUSY'].includes(cause.code)
      ? 'Ist dort noch eine Datei in einem anderen Programm geöffnet? Schließe es und versuche es erneut.'
      : 'Prüfe Pfad, Schreibrechte und Speicherplatz oder wähle mit --dest einen anderen Ort.';
    throw new Error(`Installation nach ${destination} nicht möglich.${alreadyWritten} ${hint} Ursache: ${cause.message}`, { cause });
  }
}

export function installSkill(options = {}) {
  const {
    global = false,
    destDir = null,
    targets = destDir ? [] : ['agents'],
    dryRun = false,
    force = false,
    cwd = process.cwd(),
  } = options;

  if (!existsSync(join(SOURCE_SKILL_DIR, 'SKILL.md'))) {
    throw new Error(`Skill-Quelle nicht gefunden unter: ${SOURCE_SKILL_DIR}`);
  }

  const destinations = resolveDestinations({ targets, global, destDir, cwd });
  // Erst alle Ziele prüfen, dann schreiben: Ein Konflikt darf keine halbe Installation hinterlassen.
  const plan = destinations.map((destination) => explainFileSystemError(destination, [], () => inspectDestination(destination)));
  if (dryRun) {
    return plan;
  }
  const existing = plan.filter((item) => item.overwritten).map((item) => item.destination);
  if (existing.length > 0 && !force) {
    throw new Error(`Ziel existiert bereits: ${existing.join(', ')}. Nutze --force zum Überschreiben.`);
  }
  return plan.map((item, index) => {
    const leftover = explainFileSystemError(item.destination, destinations.slice(0, index), () => writeSkill(item.destination));
    return { ...item, leftover };
  });
}
