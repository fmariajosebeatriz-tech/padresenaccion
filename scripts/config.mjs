import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

export const ROOT_DIR = process.cwd();
export const AUDIO_EXTENSIONS = new Set(['.mp3', '.wav', '.m4a', '.aac', '.ogg', '.flac', '.wma']);

export function parseArgs(argv = process.argv.slice(2)) {
  const args = {};

  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];

    if (!value.startsWith('--')) {
      continue;
    }

    const key = value.slice(2);
    const next = argv[index + 1];

    if (!next || next.startsWith('--')) {
      args[key] = true;
      continue;
    }

    args[key] = next;
    index += 1;
  }

  return args;
}

export function resolveFromRoot(...segments) {
  return path.resolve(ROOT_DIR, ...segments);
}

export async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, 'utf8'));
}

export async function loadProject(projectArg) {
  const projectDir = path.resolve(ROOT_DIR, projectArg || 'Videos/Dinocho_Tiene_Miedo_a_la_Oscuridad');
  const configPath = path.join(projectDir, 'video.config.json');

  if (!existsSync(configPath)) {
    throw new Error(`No encontre video.config.json en ${projectDir}`);
  }

  const config = await readJson(configPath);

  return { config, configPath, projectDir };
}

export async function ensureDir(dirPath) {
  await mkdir(dirPath, { recursive: true });
}

export async function findAudioFile(projectDir, config, explicitAudio) {
  if (explicitAudio) {
    const resolved = path.resolve(ROOT_DIR, explicitAudio);
    return existsSync(resolved) ? resolved : null;
  }

  if (config.audio) {
    const configured = path.resolve(projectDir, config.audio);
    return existsSync(configured) ? configured : null;
  }

  const audioDir = path.resolve(projectDir, config.audioDir || 'audio');

  if (!existsSync(audioDir)) {
    return null;
  }

  const entries = await readdir(audioDir, { withFileTypes: true });
  const audioFiles = entries
    .filter((entry) => entry.isFile() && AUDIO_EXTENSIONS.has(path.extname(entry.name).toLowerCase()))
    .map((entry) => path.join(audioDir, entry.name))
    .sort((a, b) => a.localeCompare(b));

  return audioFiles[0] || null;
}

export function findClientSecretPath(explicitPath) {
  const candidates = [
    explicitPath,
    process.env.GOOGLE_CLIENT_SECRET_PATH,
    path.join(ROOT_DIR, 'client_secret.json')
  ].filter(Boolean);

  for (const candidate of candidates) {
    const resolved = path.resolve(candidate);
    if (existsSync(resolved)) {
      return resolved;
    }
  }

  return null;
}

export function tokenPath(explicitPath) {
  return path.resolve(ROOT_DIR, explicitPath || process.env.YOUTUBE_TOKEN_PATH || '.secrets/youtube-token.json');
}

export function projectPath(projectDir, relativePath) {
  return path.resolve(projectDir, relativePath);
}

export function seconds(value) {
  return Number.parseFloat(Number(value).toFixed(3));
}
