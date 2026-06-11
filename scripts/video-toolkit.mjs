import { existsSync, statSync } from 'node:fs';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import { createCanvas, loadImage } from 'canvas';
import ffmpegPath from 'ffmpeg-static';
import ffprobeStatic from 'ffprobe-static';
import {
  AUDIO_EXTENSIONS,
  ROOT_DIR,
  ensureDir,
  findAudioFile,
  loadProject,
  projectPath,
  readJson,
  seconds
} from './config.mjs';

export const VIDEO_EXTENSIONS = new Set(['.mp4', '.mov', '.mkv', '.avi', '.webm']);
export const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp']);
export const SUBTITLE_EXTENSIONS = new Set(['.srt', '.vtt', '.ass']);
export const ffprobePath = ffprobeStatic.path ?? ffprobeStatic;

export function relativeToRoot(filePath) {
  return path.relative(ROOT_DIR, filePath).replaceAll(path.sep, '/');
}

export function slash(filePath) {
  return filePath.replaceAll('\\', '/');
}

export function resolveRootPath(value) {
  return path.resolve(ROOT_DIR, value);
}

export async function writeJson(filePath, value) {
  await ensureDir(path.dirname(filePath));
  await writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

export async function writeText(filePath, value) {
  await ensureDir(path.dirname(filePath));
  await writeFile(filePath, value, 'utf8');
}

export async function listVideoProjects() {
  const videosDir = path.join(ROOT_DIR, 'Videos');
  if (!existsSync(videosDir)) {
    return [];
  }

  const entries = await readdir(videosDir, { withFileTypes: true });
  const projects = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) {
      continue;
    }

    const projectDir = path.join(videosDir, entry.name);
    const configPath = path.join(projectDir, 'video.config.json');
    if (!existsSync(configPath)) {
      continue;
    }

    projects.push({
      name: entry.name,
      project: `Videos/${entry.name}`,
      projectDir,
      configPath
    });
  }

  return projects.sort((a, b) => a.name.localeCompare(b.name));
}

export async function loadProjectByArg(projectArg) {
  if (projectArg) {
    return loadProject(projectArg);
  }

  return loadProject('Videos/Dinocho_Tiene_Miedo_a_la_Oscuridad');
}

export async function readMaybeJson(filePath) {
  try {
    return await readJson(filePath);
  } catch {
    return null;
  }
}

export async function countFiles(dirPath, extensions) {
  if (!existsSync(dirPath)) {
    return 0;
  }

  let count = 0;
  const entries = await readdir(dirPath, { withFileTypes: true });

  for (const entry of entries) {
    const childPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      count += await countFiles(childPath, extensions);
      continue;
    }

    if (!extensions || extensions.has(path.extname(entry.name).toLowerCase())) {
      count += 1;
    }
  }

  return count;
}

export async function findFiles(dirPath, extensions, limit = 500) {
  if (!existsSync(dirPath)) {
    return [];
  }

  const found = [];

  async function walk(currentDir) {
    if (found.length >= limit) {
      return;
    }

    const entries = await readdir(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      if (found.length >= limit) {
        return;
      }

      const childPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        await walk(childPath);
        continue;
      }

      if (!extensions || extensions.has(path.extname(entry.name).toLowerCase())) {
        found.push(childPath);
      }
    }
  }

  await walk(dirPath);
  return found.sort((a, b) => a.localeCompare(b));
}

export function pickProjectVideoPath(projectDir, config, explicitFile) {
  if (explicitFile) {
    return path.resolve(ROOT_DIR, explicitFile);
  }

  const candidates = [
    config.finalOutput,
    config.output,
    '04_render/video.mp4'
  ].filter(Boolean);

  for (const candidate of candidates) {
    const resolved = path.resolve(projectDir, candidate);
    if (existsSync(resolved)) {
      return resolved;
    }
  }

  return path.resolve(projectDir, candidates[0] || '04_render/video.mp4');
}

export async function projectSummary(projectArg) {
  const { config, configPath, projectDir } = await loadProject(projectArg);
  const audioPath = await findAudioFile(projectDir, config);
  const outputPath = pickProjectVideoPath(projectDir, config);
  const thumbnailPath = config.thumbnail ? projectPath(projectDir, config.thumbnail) : null;

  return {
    project: relativeToRoot(projectDir),
    configPath: relativeToRoot(configPath),
    title: config.title || config.project || path.basename(projectDir),
    slug: config.slug || '',
    scenes: Array.isArray(config.scenes) ? config.scenes.length : 0,
    sceneDurationSeconds: Array.isArray(config.scenes)
      ? seconds(config.scenes.reduce((sum, scene) => sum + Number(scene.duration || 0), 0))
      : 0,
    format: describeExpectedFormat(config),
    audioPath: audioPath ? relativeToRoot(audioPath) : null,
    audioExists: Boolean(audioPath),
    thumbnailPath: thumbnailPath ? relativeToRoot(thumbnailPath) : null,
    thumbnailExists: thumbnailPath ? existsSync(thumbnailPath) : false,
    outputPath: relativeToRoot(outputPath),
    outputExists: existsSync(outputPath),
    renderFiles: await countFiles(path.join(projectDir, '04_render'), VIDEO_EXTENSIONS),
    shortFiles: await countFiles(path.join(projectDir, '05_shorts'), VIDEO_EXTENSIONS),
    images: await countFiles(path.join(projectDir, '03_assets'), IMAGE_EXTENSIONS),
    subtitles: await countFiles(path.join(projectDir, '01_documentos'), SUBTITLE_EXTENSIONS)
  };
}

export function describeExpectedFormat(config = {}) {
  if (config.format?.width && config.format?.height) {
    return {
      width: Number(config.format.width),
      height: Number(config.format.height),
      fps: Number(config.format.fps || 30),
      aspect: Number(config.format.width) > Number(config.format.height) ? '16:9' : '9:16'
    };
  }

  if (config.targetResolution) {
    const [width, height] = String(config.targetResolution).split('x').map(Number);
    return {
      width,
      height,
      fps: Number(config.fps || 30),
      aspect: width > height ? '16:9' : '9:16'
    };
  }

  if (config.aspectRatio === '9:16' || config.format === 'short') {
    return { width: 1080, height: 1920, fps: 30, aspect: '9:16' };
  }

  return { width: 1920, height: 1080, fps: 30, aspect: '16:9' };
}

export function probeMedia(filePath, { streams = true, format = true } = {}) {
  const args = ['-v', 'error'];

  if (streams) {
    args.push('-show_streams');
  }

  if (format) {
    args.push('-show_format');
  }

  args.push('-of', 'json', filePath);

  const result = spawnSync(ffprobePath, args, { encoding: 'utf8' });
  if (result.status !== 0) {
    throw new Error(`No pude leer ${filePath}: ${result.stderr || result.stdout}`);
  }

  const payload = JSON.parse(result.stdout || '{}');
  const video = payload.streams?.find((stream) => stream.codec_type === 'video') || null;
  const audio = payload.streams?.find((stream) => stream.codec_type === 'audio') || null;

  return {
    path: filePath,
    exists: existsSync(filePath),
    duration: Number(payload.format?.duration || video?.duration || audio?.duration || 0),
    size: Number(payload.format?.size || (existsSync(filePath) ? statSync(filePath).size : 0)),
    format: payload.format || {},
    video,
    audio,
    width: Number(video?.width || 0),
    height: Number(video?.height || 0),
    fps: parseFrameRate(video?.r_frame_rate || video?.avg_frame_rate),
    videoCodec: video?.codec_name || null,
    audioCodec: audio?.codec_name || null,
    hasAudio: Boolean(audio)
  };
}

export function parseFrameRate(value) {
  if (!value || value === '0/0') {
    return 0;
  }

  if (!String(value).includes('/')) {
    return Number(value) || 0;
  }

  const [num, den] = String(value).split('/').map(Number);
  return den ? num / den : 0;
}

export function formatDuration(totalSeconds) {
  const value = Math.max(0, Number(totalSeconds || 0));
  const hours = Math.floor(value / 3600);
  const minutes = Math.floor((value % 3600) / 60);
  const secondsPart = Math.round(value % 60).toString().padStart(2, '0');

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secondsPart}`;
  }

  return `${minutes}:${secondsPart}`;
}

export function formatBytes(bytes) {
  const value = Number(bytes || 0);
  if (value < 1024 * 1024) {
    return `${Math.round(value / 1024)} KB`;
  }

  if (value < 1024 * 1024 * 1024) {
    return `${(value / (1024 * 1024)).toFixed(1)} MB`;
  }

  return `${(value / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function run(command, commandArgs, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, commandArgs, {
      stdio: options.capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
      windowsHide: true,
      cwd: options.cwd || ROOT_DIR
    });

    let stdout = '';
    let stderr = '';

    if (options.capture) {
      child.stdout?.on('data', (chunk) => {
        stdout += chunk.toString();
      });
      child.stderr?.on('data', (chunk) => {
        stderr += chunk.toString();
      });
    }

    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0 || options.allowFailure) {
        resolve({ code, stdout, stderr });
        return;
      }

      reject(new Error(`${path.basename(command)} termino con codigo ${code}${stderr ? `: ${stderr}` : ''}`));
    });
  });
}

export function runSync(command, commandArgs, options = {}) {
  const result = spawnSync(command, commandArgs, {
    encoding: 'utf8',
    windowsHide: true,
    cwd: options.cwd || ROOT_DIR
  });

  if (result.status !== 0 && !options.allowFailure) {
    throw new Error(`${path.basename(command)} termino con codigo ${result.status}: ${result.stderr || result.stdout}`);
  }

  return result;
}

export async function runFfmpeg(commandArgs, options = {}) {
  return run(ffmpegPath, commandArgs, options);
}

export async function extractFrame({ inputPath, outputPath, timeSeconds, width = null }) {
  await ensureDir(path.dirname(outputPath));
  const args = [
    '-y',
    '-hide_banner',
    '-loglevel',
    'error',
    '-ss',
    String(Math.max(0, Number(timeSeconds || 0))),
    '-i',
    inputPath,
    '-frames:v',
    '1'
  ];

  if (width) {
    args.push('-vf', `scale=${Number(width)}:-2`);
  }

  args.push('-update', '1', '-q:v', '2', outputPath);
  await runFfmpeg(args);
}

export async function createContactSheet({ imagePaths, outputPath, columns = 3, tileWidth = 420, tileHeight = 236 }) {
  if (!imagePaths.length) {
    throw new Error('No hay imagenes para armar contact sheet.');
  }

  const labelHeight = 38;
  const gap = 14;
  const rows = Math.ceil(imagePaths.length / columns);
  const width = columns * tileWidth + (columns + 1) * gap;
  const height = rows * (tileHeight + labelHeight) + (rows + 1) * gap;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f5f7fb';
  ctx.fillRect(0, 0, width, height);

  for (let index = 0; index < imagePaths.length; index += 1) {
    const imagePath = imagePaths[index];
    const image = await loadImage(imagePath);
    const col = index % columns;
    const row = Math.floor(index / columns);
    const x = gap + col * (tileWidth + gap);
    const y = gap + row * (tileHeight + labelHeight + gap);

    roundRect(ctx, x, y, tileWidth, tileHeight + labelHeight, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    drawImageCover(ctx, image, x, y, tileWidth, tileHeight);

    ctx.fillStyle = '#263241';
    ctx.font = '18px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(path.basename(imagePath), x + tileWidth / 2, y + tileHeight + labelHeight / 2);
  }

  await ensureDir(path.dirname(outputPath));
  await writeFile(outputPath, canvas.toBuffer('image/jpeg', { quality: 0.9 }));
}

export function drawImageCover(ctx, image, x, y, width, height) {
  const scale = Math.max(width / image.width, height / image.height);
  const drawWidth = image.width * scale;
  const drawHeight = image.height * scale;
  const drawX = x + (width - drawWidth) / 2;
  const drawY = y + (height - drawHeight) / 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();
  ctx.drawImage(image, drawX, drawY, drawWidth, drawHeight);
  ctx.restore();
}

export function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export function markdownTable(headers, rows) {
  const header = `| ${headers.join(' | ')} |`;
  const divider = `| ${headers.map(() => '---').join(' | ')} |`;
  const body = rows.map((row) => `| ${row.map((cell) => String(cell ?? '').replaceAll('\n', '<br>')).join(' | ')} |`);
  return [header, divider, ...body].join('\n');
}

export async function loadShortsConfig(projectDir, explicitConfig) {
  const candidates = [
    explicitConfig ? path.resolve(ROOT_DIR, explicitConfig) : null,
    path.join(projectDir, '05_shorts', 'shorts.config.json'),
    path.join(projectDir, 'shorts.config.json')
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      const payload = await readMaybeJson(candidate);
      return {
        path: candidate,
        config: payload
      };
    }
  }

  return {
    path: candidates[0] || path.join(projectDir, '05_shorts', 'shorts.config.json'),
    config: null
  };
}

export function scoreStatus(errors, warnings) {
  if (errors.length) {
    return 'error';
  }

  if (warnings.length) {
    return 'warning';
  }

  return 'ok';
}

export function fileInfo(filePath) {
  if (!filePath || !existsSync(filePath)) {
    return null;
  }

  const info = statSync(filePath);
  return {
    path: relativeToRoot(filePath),
    bytes: info.size,
    size: formatBytes(info.size),
    mtime: info.mtime.toISOString()
  };
}

export function isAudioFile(filePath) {
  return AUDIO_EXTENSIONS.has(path.extname(filePath).toLowerCase());
}
