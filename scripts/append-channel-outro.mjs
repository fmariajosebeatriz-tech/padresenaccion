import { existsSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import ffmpegPath from 'ffmpeg-static';
import ffprobe from 'ffprobe-static';
import { ensureDir, loadProject, parseArgs, projectPath, seconds } from './config.mjs';

const args = parseArgs();
const { config, projectDir } = await loadProject(args.project);

const sourcePath = path.resolve(projectDir, args.input || config.output || '04_render/video.mp4');
const outroPath = path.resolve(
  process.cwd(),
  args.outro ||
    config.channelOutro?.video ||
    'Canal/01_branding/outro/outro_dinocho_heygen_aprobado_16x9_suscribete_estrellas_megusta.mp4'
);
const outputPath = path.resolve(
  projectDir,
  args.output ||
    config.finalOutput ||
    buildDefaultOutput(config.output || '04_render/video.mp4')
);

if (!existsSync(sourcePath)) {
  throw new Error(`No encontré el video base: ${sourcePath}`);
}

if (!existsSync(outroPath)) {
  throw new Error(`No encontré el cierre del canal: ${outroPath}`);
}

await ensureDir(path.dirname(outputPath));

const sourceInfo = probeVideo(sourcePath);
const width = Number(sourceInfo.width || config.format?.width || 1920);
const height = Number(sourceInfo.height || config.format?.height || 1080);
const fps = Number(config.format?.fps || sourceInfo.fps || 30);

const filterComplex = [
  `[0:v]scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height},setsar=1,fps=${fps},format=yuv420p[v0]`,
  `[1:v]scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height},setsar=1,fps=${fps},format=yuv420p[v1]`,
  '[0:a:0]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo[a0]',
  '[1:a:0]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo[a1]',
  '[v0][a0][v1][a1]concat=n=2:v=1:a=1[v][a]'
].join(';');

console.log(`Agregando cierre del canal: ${path.relative(process.cwd(), outroPath)}`);
console.log(`Video base: ${path.relative(process.cwd(), sourcePath)}`);
console.log(`Video final: ${path.relative(process.cwd(), outputPath)}`);

await run(ffmpegPath, [
  '-y',
  '-hide_banner',
  '-i',
  sourcePath,
  '-i',
  outroPath,
  '-filter_complex',
  filterComplex,
  '-map',
  '[v]',
  '-map',
  '[a]',
  '-c:v',
  'libx264',
  '-preset',
  'veryfast',
  '-crf',
  String(config.format?.videoCrf || 18),
  '-c:a',
  'aac',
  '-b:a',
  String(config.format?.audioBitrate || '192k'),
  '-movflags',
  '+faststart',
  outputPath
]);

const finalInfo = probeFormat(outputPath);
console.log(`Listo: ${outputPath}`);
console.log(`Duración final: ${formatDuration(finalInfo.duration)} (${seconds(finalInfo.duration)}s)`);

function buildDefaultOutput(configuredOutput) {
  const parsed = path.parse(configuredOutput);
  return path.join(parsed.dir, `${parsed.name}_final_con_outro${parsed.ext || '.mp4'}`);
}

function probeVideo(filePath) {
  const result = spawnSync(ffprobe.path, [
    '-v',
    'error',
    '-select_streams',
    'v:0',
    '-show_entries',
    'stream=width,height,r_frame_rate',
    '-of',
    'json',
    filePath
  ], { encoding: 'utf8' });

  if (result.status !== 0) {
    throw new Error(`No pude leer el video: ${result.stderr || result.stdout}`);
  }

  const stream = JSON.parse(result.stdout).streams?.[0] || {};
  return {
    width: Number(stream.width),
    height: Number(stream.height),
    fps: parseFrameRate(stream.r_frame_rate)
  };
}

function probeFormat(filePath) {
  const result = spawnSync(ffprobe.path, [
    '-v',
    'error',
    '-show_entries',
    'format=duration,size',
    '-of',
    'json',
    filePath
  ], { encoding: 'utf8' });

  if (result.status !== 0) {
    throw new Error(`No pude leer el archivo final: ${result.stderr || result.stdout}`);
  }

  const format = JSON.parse(result.stdout).format || {};
  return {
    duration: Number(format.duration || 0),
    size: Number(format.size || 0)
  };
}

function parseFrameRate(value) {
  if (!value || !value.includes('/')) {
    return Number(value) || 30;
  }

  const [num, den] = value.split('/').map(Number);
  return den ? num / den : 30;
}

function run(command, commandArgs) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, commandArgs, { stdio: 'inherit' });

    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) {
        resolve();
        return;
      }

      reject(new Error(`ffmpeg terminó con código ${code}`));
    });
  });
}

function formatDuration(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const secondsPart = Math.round(totalSeconds % 60).toString().padStart(2, '0');
  return `${minutes}:${secondsPart}`;
}
