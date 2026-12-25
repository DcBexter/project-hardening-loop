import { cpSync, existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, rmSync, statSync, unlinkSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const SKILL_NAME = 'project-hardening-loop';
const PACKAGE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE_SKILL_DIR = join(PACKAGE_ROOT, 'skills', SKILL_NAME);

const TARGET_RELATIVE_DIRS = Object.freeze({
  agents: { project: '.agents/skills', global: '.agents/skills', label: 'Agent Skills Standard (Antigravity, Codex, universell)' },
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

function resolveDestinations({ targets, global, destDir, cwd, homeDir }) {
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
  const destinations = selectedTargets.map((target) => {
    const config = TARGET_RELATIVE_DIRS[target];
    return resolve(global ? join(homeDir, config.global) : join(cwd, config.project), SKILL_NAME);
  });
  return [...new Set(destinations)];
}

function assertValidArgument({ kind, name, rawName, value }) {
  if (kind === 'option-terminator') {
    return;
  }
  if (kind === 'positional' || !Object.hasOwn(CLI_OPTIONS, name)) {
    throw new Error(`Unbekannte Option "${rawName ?? value}". Nutze --help für alle Optionen.`);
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
  tokens.forEach(assertValidArgument);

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

function isSameOrInside(parent, child) {
  const path = relative(parent, child);
  return path !== '..' && !path.startsWith(`..${sep}`) && !isAbsolute(path);
}

// Der Ordner muss noch nicht existieren: Aufgelöst wird dann der nächste vorhandene Elternordner.
function resolveRealDirectory(path) {
  const parent = dirname(path);
  if (parent !== path && !lstatSync(path, { throwIfNoEntry: false })) {
    return join(resolveRealDirectory(parent), basename(path));
  }
  if (!statSync(path).isDirectory()) {
    throw new Error(`Kein Verzeichnis: ${path}. Dort kann kein Skill installiert werden.`);
  }
  return realpathSync.native(path);
}

function isInstalledSkill(directory) {
  try {
    const [, frontmatter] = readFileSync(join(directory, 'SKILL.md'), 'utf8').split(/^---\r?$/m);
    return frontmatter.split(/\r?\n/).includes(`name: ${SKILL_NAME}`);
  } catch {
    return false;
  }
}

function inspectDestination(destination) {
  const entry = lstatSync(destination, { throwIfNoEntry: false });
  const isLink = Boolean(entry?.isSymbolicLink());
  const hasContent = isLink ? existsSync(destination) : Boolean(entry); // false auch bei hängendem Link

  const realDestination = hasContent
    ? realpathSync.native(destination)
    : join(resolveRealDirectory(dirname(destination)), SKILL_NAME);
  const realSource = realpathSync.native(SOURCE_SKILL_DIR);
  if (isSameOrInside(realSource, realDestination) || isSameOrInside(realDestination, realSource)) {
    throw new Error(`Ziel überschneidet sich mit der Skill-Quelle ${realSource}: ${destination}. Wähle ein anderes Ziel.`);
  }
  if (hasContent && !isInstalledSkill(destination)) {
    throw new Error(`Ziel existiert bereits, ist aber keine Installation von ${SKILL_NAME}: ${destination}. Auch --force ersetzt es nicht; verschiebe oder lösche es selbst.`);
  }
  return { destination, overwritten: Boolean(entry), isLink };
}

function writeSkill({ destination, overwritten }) {
  if (overwritten) {
    // Neu geprüft, weil ein früheres Ziel desselben Laufs den Link schon ersetzt haben kann.
    if (lstatSync(destination).isSymbolicLink()) {
      unlinkSync(destination);
    } else {
      rmSync(destination, { recursive: true, force: true });
    }
  }
  mkdirSync(dirname(destination), { recursive: true });
  cpSync(SOURCE_SKILL_DIR, destination, { recursive: true });
}

function explainFileSystemError(destination, written, action) {
  try {
    return action();
  } catch (cause) {
    if (!cause.code) {
      throw cause;
    }
    const alreadyWritten = written.length > 0 ? ` Bereits geschrieben: ${written.join(', ')}.` : '';
    throw new Error(`Installation nach ${destination} nicht möglich.${alreadyWritten} Ursache: ${cause.message}`, { cause });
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
    homeDir = homedir(),
  } = options;

  if (!existsSync(join(SOURCE_SKILL_DIR, 'SKILL.md'))) {
    throw new Error(`Skill-Quelle nicht gefunden unter: ${SOURCE_SKILL_DIR}`);
  }

  const destinations = resolveDestinations({ targets, global, destDir, cwd, homeDir });
  // Erst alle Ziele prüfen, dann schreiben: Ein Konflikt darf keine halbe Installation hinterlassen.
  const plan = destinations.map((destination) => explainFileSystemError(destination, [], () => inspectDestination(destination)));
  if (dryRun) {
    return plan;
  }
  const existing = plan.filter((item) => item.overwritten).map((item) => item.destination);
  if (existing.length > 0 && !force) {
    throw new Error(`Ziel existiert bereits: ${existing.join(', ')}. Nutze --force zum Überschreiben.`);
  }
  for (const [index, item] of plan.entries()) {
    explainFileSystemError(item.destination, destinations.slice(0, index), () => writeSkill(item));
  }
  return plan;
}
