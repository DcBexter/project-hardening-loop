import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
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

export function resolveInstallDestination({ target = 'agents', global = false, destDir, cwd = process.cwd(), homeDir = homedir() }) {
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

  const resolvedTargets = destDir ? [null] : [...new Set(targets)];
  const installedPaths = [];
  const seenDestinations = new Set();

  for (const target of resolvedTargets) {
    const destination = resolveInstallDestination({ target, global, destDir, cwd, homeDir });
    if (seenDestinations.has(destination)) {
      continue;
    }
    seenDestinations.add(destination);

    const alreadyExists = existsSync(destination);
    if (alreadyExists && !force && !dryRun) {
      throw new Error(`Ziel existiert bereits: ${destination}. Nutze --force zum Überschreiben.`);
    }

    if (!dryRun) {
      if (alreadyExists) {
        rmSync(destination, { recursive: true, force: true });
      }
      mkdirSync(dirname(destination), { recursive: true });
      cpSync(SOURCE_SKILL_DIR, destination, { recursive: true });
    }

    installedPaths.push({ destination, overwritten: alreadyExists, dryRun });
  }

  return installedPaths;
}
