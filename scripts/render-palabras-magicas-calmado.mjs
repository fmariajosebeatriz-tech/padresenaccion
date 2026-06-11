import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import { createCanvas, registerFont } from 'canvas';
import ffmpegPath from 'ffmpeg-static';
import ffprobe from 'ffprobe-static';
import { ensureDir, loadProject, parseArgs, projectPath, seconds } from './config.mjs';

const args = parseArgs();
const { config, projectDir } = await loadProject(args.project || 'Videos/Dinocho_Palabras_Magicas');
const format = {
  width: Number(config.format?.width || 1920),
  height: Number(config.format?.height || 1080),
  fps: Number(config.format?.fps || 30),
  videoCrf: String(args.crf || config.format?.videoCrf || 18),
  audioBitrate: String(config.format?.audioBitrate || '192k')
};

const audioPath = path.resolve(projectDir, args.audio || '03_assets/audio/dinocho_palabras_magicas_nueva_cancion_dos_vueltas.m4a');
const outputPath = path.resolve(projectDir, args.output || '04_render/dinocho_palabras_magicas_calmado_hola_gracias.mp4');
const workDir = path.resolve(projectDir, 'tmp', 'render_palabras_calmado');
const overlayDir = path.join(workDir, 'overlays');
const fontPath = 'C:\\Users\\user\\AppData\\Local\\CapCut\\Apps\\8.7.0.3685\\Resources\\Font\\SystemFont\\CapCutSansText-Bold.otf';
const playfulFontPath = 'C:\\Windows\\Fonts\\comicbd.ttf';

if (existsSync(fontPath)) {
  registerFont(fontPath, { family: 'CapCut Sans' });
}
if (existsSync(playfulFontPath)) {
  registerFont(playfulFontPath, { family: 'Playful Letters' });
}
if (!existsSync(audioPath)) {
  throw new Error(`No encontre el audio de dos vueltas: ${audioPath}`);
}

await ensureDir(path.dirname(outputPath));
await ensureDir(workDir);
await ensureDir(overlayDir);

const scenes = buildCalmScenes(config, projectDir, probeDuration(audioPath));
const overlayAssets = await createOverlayAssets(overlayDir);
const overlayEvents = buildOverlayEvents(overlayAssets);

console.log(`Render calmado: ${path.relative(process.cwd(), outputPath)}`);
console.log(`Escenas: ${scenes.length} | Palabras: HOLA y GRACIAS | Audio: ${path.basename(audioPath)}`);

await renderBaseWithOverlays({ scenes, audioPath, outputPath, overlayEvents });

console.log(`Video calmado listo: ${outputPath}`);

function buildCalmScenes(projectConfig, baseDir, audioDuration) {
  const indexes = [
    0, 1, 2, 4, 5, 6, 8, 9, 10, 14,
    15, 16, 17, 19, 20, 21, 23, 24, 25, 29
  ];
  const selected = indexes.map((index) => projectConfig.scenes?.[index]).filter(Boolean);
  if (!selected.length) {
    throw new Error('No encontre escenas para renderizar.');
  }

  for (const scene of selected) {
    const imagePath = projectPath(baseDir, scene.image);
    if (!existsSync(imagePath)) {
      throw new Error(`No encontre la imagen de escena: ${imagePath}`);
    }
  }

  const sceneDuration = audioDuration / selected.length;
  return selected.map((scene, index) => ({
    imagePath: projectPath(baseDir, scene.image),
    duration: index === selected.length - 1
      ? seconds(audioDuration - sceneDuration * index)
      : seconds(sceneDuration)
  }));
}

async function createOverlayAssets(dir) {
  const assets = new Map();
  assets.set('title', await createSticker(path.join(dir, 'title_hola_gracias.png'), 'HOLA Y GRACIAS', '#70dfff', '#2384a8', 44));
  assets.set('hola', await createSticker(path.join(dir, 'hola.png'), 'HOLA', '#40cfff', '#1d87b4', 64));
  assets.set('gracias', await createSticker(path.join(dir, 'gracias.png'), 'GRACIAS', '#ff9bd2', '#a93675', 58));
  return assets;
}

async function createSticker(filePath, label, accentColor, shadowColor, fontSize) {
  const canvasMeasure = createCanvas(10, 10);
  const measure = canvasMeasure.getContext('2d');
  measure.font = `800 ${fontSize}px "Playful Letters", "CapCut Sans", Arial, sans-serif`;
  const textWidth = Math.ceil(measure.measureText(label).width);
  const width = Math.max(360, textWidth + 150);
  const height = fontSize + 76;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.shadowColor = 'rgba(20, 46, 62, 0.28)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  roundedRect(ctx, 12, 12, width - 24, height - 24, 34);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.fill();
  ctx.restore();

  const gradient = ctx.createLinearGradient(22, 22, width - 22, height - 22);
  gradient.addColorStop(0, accentColor);
  gradient.addColorStop(0.48, '#ffffff');
  gradient.addColorStop(1, '#fff8cb');
  roundedRect(ctx, 24, 24, width - 48, height - 48, 26);
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.stroke();

  ctx.font = `800 ${fontSize}px "Playful Letters", "CapCut Sans", Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(20, 46, 62, 0.22)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 3;
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.98)';
  ctx.strokeText(label, width / 2, height / 2 + 2);
  ctx.shadowBlur = 0;
  ctx.lineWidth = 4;
  ctx.strokeStyle = shadowColor;
  ctx.strokeText(label, width / 2, height / 2 + 2);
  ctx.fillStyle = accentColor;
  ctx.fillText(label, width / 2, height / 2 + 2);

  await writeFile(filePath, canvas.toBuffer('image/png'));
  return { path: filePath, width, height };
}

function buildOverlayEvents(assets) {
  const cycle = 42.96;
  const cues = [
    ['hola', 19.72, 21.18],
    ['gracias', 23.1, 24.18],
    ['hola', 29.02, 30.48],
    ['gracias', 32.05, 33.18]
  ];
  const events = [
    event('title', assets.get('title'), 0.35, 2.8, -0.43, -0.74, 0)
  ];

  for (let loop = 0; loop < 2; loop += 1) {
    for (const [key, start, end] of cues) {
      events.push(event(key, assets.get(key), start + loop * cycle, end + loop * cycle, 0, 0.64, loop));
    }
  }
  return events;
}

function event(key, asset, start, end, xNorm, yNorm, loop) {
  const x = Math.round((format.width - asset.width) / 2 + xNorm * format.width / 2);
  const y = Math.round((format.height - asset.height) / 2 + yNorm * format.height / 2);
  return {
    key,
    asset,
    start: seconds(start),
    end: seconds(end),
    duration: seconds(end - start),
    x,
    y,
    loop
  };
}

async function renderBaseWithOverlays({ scenes, audioPath: selectedAudioPath, outputPath: targetPath, overlayEvents }) {
  const transitionDuration = 0.55;
  const filters = [];
  const ffmpegArgs = ['-y', '-hide_banner'];

  for (const scene of scenes) {
    ffmpegArgs.push('-i', scene.imagePath);
  }
  ffmpegArgs.push('-i', selectedAudioPath);
  for (const overlayEvent of overlayEvents) {
    ffmpegArgs.push('-loop', '1', '-t', String(overlayEvent.duration), '-i', overlayEvent.asset.path);
  }

  scenes.forEach((scene, index) => {
    const clipDuration = index < scenes.length - 1 ? seconds(scene.duration + transitionDuration) : scene.duration;
    const frames = Math.max(1, Math.round(clipDuration * format.fps));
    filters.push(
      `[${index}:v]` +
      `scale=${format.width}:${format.height}:force_original_aspect_ratio=increase,` +
      `crop=${format.width}:${format.height},setsar=1,` +
      `zoompan=z='1.012+0.004*sin(on/${frames}*PI)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=${format.width}x${format.height}:fps=${format.fps},` +
      `trim=duration=${clipDuration},setpts=PTS-STARTPTS,settb=AVTB,format=yuv420p` +
      `[v${index}]`
    );
  });

  let previousLabel = 'v0';
  let offset = scenes[0].duration;
  for (let index = 1; index < scenes.length; index += 1) {
    const nextLabel = index === scenes.length - 1 ? 'vbase' : `xf${index}`;
    filters.push(
      `[${previousLabel}][v${index}]` +
      `xfade=transition=fade:duration=${transitionDuration}:offset=${seconds(offset)},` +
      'format=yuv420p,settb=AVTB' +
      `[${nextLabel}]`
    );
    previousLabel = nextLabel;
    offset += scenes[index].duration;
  }

  filters.push('[vbase]eq=contrast=1.035:saturation=1.08:brightness=0.004,format=yuv420p[v0out]');
  overlayEvents.forEach((overlayEvent, index) => {
    const inputIndex = scenes.length + 1 + index;
    const overlayLabel = `ov${index}`;
    const outputLabel = `v${index + 1}out`;
    const fade = Math.min(0.24, Math.max(0.12, overlayEvent.duration / 3));
    const fadeOutStart = seconds(Math.max(0.01, overlayEvent.duration - fade));
    filters.push(
      `[${inputIndex}:v]format=rgba,` +
      `fade=t=in:st=0:d=${seconds(fade)}:alpha=1,` +
      `fade=t=out:st=${fadeOutStart}:d=${seconds(fade)}:alpha=1,` +
      `setpts=PTS-STARTPTS+${overlayEvent.start}/TB[${overlayLabel}]`
    );
    filters.push(
      `[v${index}out][${overlayLabel}]` +
      `overlay=x='${overlayEvent.x}':y='${overlayEvent.y}':format=auto:eof_action=pass` +
      `[${outputLabel}]`
    );
  });

  const finalLabel = `v${overlayEvents.length}out`;
  filters.push(`[${finalLabel}]format=yuv420p[vout]`);

  ffmpegArgs.push(
    '-filter_complex',
    filters.join(';'),
    '-map',
    '[vout]',
    '-map',
    `${scenes.length}:a:0`,
    '-c:v',
    'libx264',
    '-preset',
    'medium',
    '-crf',
    format.videoCrf,
    '-r',
    String(format.fps),
    '-c:a',
    'aac',
    '-b:a',
    format.audioBitrate,
    '-shortest',
    '-movflags',
    '+faststart',
    targetPath
  );

  await run(ffmpegPath, ffmpegArgs);
}

function probeDuration(filePath) {
  const result = spawnSync(ffprobe.path, [
    '-v',
    'error',
    '-show_entries',
    'format=duration',
    '-of',
    'default=noprint_wrappers=1:nokey=1',
    filePath
  ], { encoding: 'utf8' });

  if (result.status !== 0) {
    throw new Error(`No pude leer la duracion: ${result.stderr || result.stdout}`);
  }

  return Number.parseFloat(result.stdout.trim());
}

function roundedRect(ctx, x, y, width, height, radius) {
  const value = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + value, y);
  ctx.lineTo(x + width - value, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + value);
  ctx.lineTo(x + width, y + height - value);
  ctx.quadraticCurveTo(x + width, y + height, x + width - value, y + height);
  ctx.lineTo(x + value, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - value);
  ctx.lineTo(x, y + value);
  ctx.quadraticCurveTo(x, y, x + value, y);
  ctx.closePath();
}

function run(command, commandArgs) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, commandArgs, { stdio: 'inherit', windowsHide: true });
    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) {
        resolve();
        return;
      }
      reject(new Error(`ffmpeg termino con codigo ${code}`));
    });
  });
}
