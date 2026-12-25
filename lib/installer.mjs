import { cpSync, existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, rmSync, statSync, unlinkSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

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

function resolveInstallDestination({ target, global, destDir, cwd, homeDir }) {
  if (destDir) {
    return resolve(cwd, destDir, SKILL_NAME);
  }
  const config = TARGET_RELATIVE_DIRS[target];
  if (!config) {
    const valid = Object.keys(TARGET_RELATIVE_DIRS).join(', ');
    throw new Error(`Unbekanntes Ziel "${target}". Gültige Ziele: ${valid}`);
  }
  const baseDir = global ? join(homeDir, config.global) : join(cwd, config.project);
  return resolve(baseDir, SKILL_NAME);
}

export function parseCliArgs(argv) {
  const options = {
    targets: [],
    global: false,
    destDir: null,
    dryRun: false,
    force: false,
    help: false,
    version: false,
    list: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      options.help = true;
    } else if (arg === '-v' || arg === '--version') {
      options.version = true;
    } else if (arg === '-l' || arg === '--list') {
      options.list = true;
    } else if (arg === '-g' || arg === '--global') {
      options.global = true;
    } else if (arg === '--dry-run') {
      options.dryRun = true;
    } else if (arg === '-f' || arg === '--force') {
      options.force = true;
    } else if (arg === '-t' || arg === '--target') {
      const value = argv[++i];
      if (!value) {
        throw new Error('Option --target erwartet einen Wert (z. B. agents, claude, codex, cursor, antigravity, all).');
      }
      options.targets.push(...value.split(',').map((item) => item.trim()).filter(Boolean));
    } else if (arg === '-d' || arg === '--dest') {
      const value = argv[++i];
      if (!value) {
        throw new Error('Option --dest erwartet einen Verzeichnispfad.');
      }
      options.destDir = value;
    } else {
      throw new Error(`Unbekannte Option "${arg}". Nutze --help für alle Optionen.`);
    }
  }

  if (options.targets.length === 0 && !options.destDir) {
    options.targets = ['agents'];
  }
  if (options.targets.includes('all')) {
    options.targets = ['agents', 'claude', 'cursor', 'antigravity'];
  }

  return options;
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
    throw new Error(`Installation nach ${destination} fehlgeschlagen.${alreadyWritten} Ursache: ${cause.message}`, { cause });
  }
}

export function installSkill(options = {}) {
  const {
    targets = ['agents'],
    global = false,
    destDir = null,
    dryRun = false,
    force = false,
    cwd = process.cwd(),
    homeDir = homedir(),
  } = options;

  if (!existsSync(join(SOURCE_SKILL_DIR, 'SKILL.md'))) {
    throw new Error(`Skill-Quelle nicht gefunden unter: ${SOURCE_SKILL_DIR}`);
  }

  const resolvedTargets = destDir ? [null] : targets;
  const destinations = [...new Set(resolvedTargets.map((target) => resolveInstallDestination({ target, global, destDir, cwd, homeDir })))];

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
