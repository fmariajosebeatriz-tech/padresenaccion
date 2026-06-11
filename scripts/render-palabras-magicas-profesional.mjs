import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import { createCanvas, registerFont } from 'canvas';
import ffmpegPath from 'ffmpeg-static';
import ffprobe from 'ffprobe-static';
import { ensureDir, findAudioFile, loadProject, parseArgs, projectPath, seconds } from './config.mjs';

const args = parseArgs();
const { config, projectDir } = await loadProject(args.project || 'Videos/Dinocho_Palabras_Magicas');
const format = {
  width: Number(config.format?.width || 1920),
  height: Number(config.format?.height || 1080),
  fps: Number(config.format?.fps || 30),
  videoCrf: String(args.crf || config.format?.videoCrf || 17),
  audioBitrate: String(config.format?.audioBitrate || '192k')
};
const audioPath = await findAudioFile(projectDir, config, args.audio);
const outputPath = path.resolve(projectDir, args.output || '04_render/dinocho_palabras_magicas_profesional.mp4');
const workDir = path.resolve(projectDir, 'tmp', 'render_palabras_profesional');
const overlayDir = path.join(workDir, 'overlays');
const basePath = path.join(workDir, 'dinocho_palabras_magicas_profesional_base.mp4');
const fontPath = 'C:\\Users\\user\\AppData\\Local\\CapCut\\Apps\\8.7.0.3685\\Resources\\Font\\SystemFont\\CapCutSansText-Bold.otf';
const playfulFontPath = 'C:\\Windows\\Fonts\\comicbd.ttf';
const handwrittenFontPath = 'C:\\Windows\\Fonts\\segoeprb.ttf';
const chunkyFontPath = 'C:\\Windows\\Fonts\\BAUHS93.TTF';

if (!audioPath) {
  throw new Error('No encontre el audio del proyecto.');
}

if (existsSync(fontPath)) {
  registerFont(fontPath, { family: 'CapCut Sans' });
}
if (existsSync(playfulFontPath)) {
  registerFont(playfulFontPath, { family: 'Playful Letters' });
}
if (existsSync(handwrittenFontPath)) {
  registerFont(handwrittenFontPath, { family: 'Handwritten Play' });
}
if (existsSync(chunkyFontPath)) {
  registerFont(chunkyFontPath, { family: 'Chunky Play' });
}

await ensureDir(path.dirname(outputPath));
await ensureDir(workDir);
await ensureDir(overlayDir);

const scenes = buildScenes(config, projectDir, audioPath);
const totalDuration = seconds(scenes.reduce((sum, scene) => sum + scene.duration, 0));
const timeline = buildTimeline(scenes);
const overlayAssets = await createOverlayAssets(overlayDir);
const overlayEvents = buildOverlayEvents(timeline, overlayAssets);

console.log(`Render profesional: ${path.relative(process.cwd(), outputPath)}`);
console.log(`Base: ${scenes.length} escenas | ${formatDuration(totalDuration)} | ${path.basename(audioPath)}`);
console.log('Direccion: movimiento editorial, transiciones sobrias, color limpio y placas tipograficas discretas.');

if (args['reuse-base'] && existsSync(basePath)) {
  console.log(`Reusando base existente: ${path.relative(process.cwd(), basePath)}`);
} else {
  await renderBaseVideo({ scenes, audioPath, outputPath: basePath, totalDuration });
}
await compositeOverlays({ inputPath: basePath, outputPath, overlayEvents });

console.log(`Video profesional listo: ${outputPath}`);

function buildScenes(projectConfig, baseDir, selectedAudioPath) {
  const configuredScenes = projectConfig.scenes || [];
  if (!configuredScenes.length) {
    throw new Error('El video.config.json no tiene escenas.');
  }

  for (const scene of configuredScenes) {
    const imagePath = projectPath(baseDir, scene.image);
    if (!existsSync(imagePath)) {
      throw new Error(`No encontre la imagen de escena: ${imagePath}`);
    }
  }

  const audioDuration = probeDuration(selectedAudioPath);
  const configuredDuration = configuredScenes.reduce((sum, scene) => sum + Number(scene.duration || 0), 0);
  const scale = projectConfig.fitScenesToAudio !== false && audioDuration > 0 && configuredDuration > 0
    ? audioDuration / configuredDuration
    : 1;

  return configuredScenes.map((scene, index) => ({
    imagePath: projectPath(baseDir, scene.image),
    duration: Math.max(1, seconds(Number(scene.duration || 1) * scale)),
    motion: editorialMotion(index, scene.motion)
  }));
}

function buildTimeline(scenes) {
  let cursor = 0;
  return scenes.map((scene, index) => {
    const item = {
      index,
      start: seconds(cursor),
      end: seconds(cursor + scene.duration),
      duration: scene.duration
    };
    cursor += scene.duration;
    return item;
  });
}

async function createOverlayAssets(dir) {
  const assets = new Map();
  const title = await createTitleCard(path.join(dir, 'title_palabras_magicas.png'));
  assets.set('title', title);

  const specs = [
    ['dinocho', 'Dinocho', '#8de95d', '#2b8a49'],
    ['ojitos', 'ojitos', '#7fd6ff', '#2d79a7'],
    ['sol', 'sol', '#ffd957', '#b77a12'],
    ['ventana', 'ventana', '#ffb36b', '#a65b22'],
    ['colita', 'colita', '#95e675', '#3a8d3d'],
    ['saltito', 'saltito', '#ff96c8', '#a93675'],
    ['saluda', 'saluda', '#76e0ff', '#277a9b'],
    ['palabra', 'palabra', '#35c8f2', '#166f8c'],
    ['chiquitita', 'chiquitita', '#ffdd65', '#b68a14'],
    ['brillar', 'brillar', '#ffe26b', '#b38d18'],
    ['suavecito', 'suavecito', '#c3a6ff', '#6553ba'],
    ['cantar', 'cantar', '#78df7b', '#218443'],
    ['hola', 'HOLA', '#40cfff', '#1d87b4'],
    ['buen-dia', 'BUEN DÍA', '#ffd95a', '#b77a12'],
    ['por-favor', 'POR FAVOR', '#72df83', '#218443'],
    ['gracias', 'GRACIAS', '#ff9bd2', '#a93675'],
    ['perdon', 'PERDÓN', '#9ed9ff', '#3474a8'],
    ['permiso', 'PERMISO', '#f5c460', '#a66d14'],
    ['hasta-luego', 'HASTA LUEGO', '#7ee7a6', '#248052'],
    ['buenas-noches', 'BUENAS NOCHES', '#c3a6ff', '#6553ba'],
    ['magia', 'MAGIA', '#ffe26b', '#b38d18'],
    ['contento', 'contento', '#ffb86c', '#aa6722'],
    ['palabras', 'PALABRAS MÁGICAS', '#35c8f2', '#166f8c'],
    ['brilla', 'BRILLA EL DÍA', '#ffe26b', '#b38d18']
  ];

  for (const [key, label, accent, shadow] of specs) {
    const asset = await createWordPill(path.join(dir, `${key}.png`), label, accent, shadow);
    assets.set(key, asset);
  }

  return assets;
}

async function createTitleCard(filePath) {
  const width = 760;
  const height = 178;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.shadowColor = 'rgba(12, 42, 62, 0.32)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 14;
  roundedRect(ctx, 16, 18, width - 32, height - 36, 34);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.fill();
  ctx.restore();

  const gradient = ctx.createLinearGradient(28, 28, width - 28, height - 28);
  gradient.addColorStop(0, 'rgba(62, 205, 242, 0.92)');
  gradient.addColorStop(0.58, 'rgba(255, 218, 83, 0.92)');
  gradient.addColorStop(1, 'rgba(123, 223, 128, 0.92)');
  roundedRect(ctx, 28, 28, width - 56, height - 56, 28);
  ctx.fillStyle = gradient;
  ctx.fill();

  roundedRect(ctx, 34, 34, width - 68, height - 68, 24);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = 'rgba(21, 64, 86, 0.78)';
  ctx.font = '700 28px "CapCut Sans", Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('Dinocho canta', 62, 64);

  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(24, 55, 72, 0.38)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 3;
  ctx.font = '800 58px "CapCut Sans", Arial, sans-serif';
  ctx.fillText('Palabras mágicas', 62, 116);

  await writeFile(filePath, canvas.toBuffer('image/png'));
  return { path: filePath, width, height };
}

async function createWordPill(filePath, label, accentColor, shadowColor) {
  const fontSize = label.length > 13 ? 48 : label.length > 9 ? 54 : 62;
  const textWidth = measureLabel(label, fontSize);
  const width = Math.max(320, Math.min(900, textWidth + 150));
  const height = 136;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.shadowColor = 'rgba(17, 44, 64, 0.28)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 12;
  roundedRect(ctx, 16, 18, width - 32, height - 34, 40);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.fill();
  ctx.restore();

  const gradient = ctx.createLinearGradient(22, 22, width - 22, height - 22);
  gradient.addColorStop(0, accentColor);
  gradient.addColorStop(0.56, '#ffffff');
  gradient.addColorStop(1, '#ffffff');
  roundedRect(ctx, 22, 22, width - 44, height - 44, 34);
  ctx.fillStyle = gradient;
  ctx.fill();

  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
  ctx.stroke();

  ctx.globalAlpha = 0.16;
  ctx.fillStyle = shadowColor;
  ctx.beginPath();
  ctx.arc(width - 82, 68, 86, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  drawDecorations(ctx, width, height, accentColor, shadowColor);
  drawPlayfulLabel(ctx, label, width, height, fontSize);

  await writeFile(filePath, canvas.toBuffer('image/png'));
  return { path: filePath, width, height };
}

function measureLabel(label, fontSize = 58) {
  const canvas = createCanvas(10, 10);
  const ctx = canvas.getContext('2d');
  ctx.font = `800 ${fontSize}px "Playful Letters", "CapCut Sans", Arial, sans-serif`;
  return Math.ceil(ctx.measureText(label).width);
}

function drawDecorations(ctx, width, height, accentColor, shadowColor) {
  const dots = [
    { x: 46, y: 34, r: 9, color: accentColor },
    { x: 72, y: height - 34, r: 7, color: '#ffffff' },
    { x: width - 54, y: 38, r: 8, color: '#ffffff' },
    { x: width - 86, y: height - 38, r: 10, color: accentColor }
  ];

  for (const dot of dots) {
    ctx.beginPath();
    ctx.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2);
    ctx.fillStyle = dot.color;
    ctx.globalAlpha = dot.color === '#ffffff' ? 0.86 : 0.72;
    ctx.fill();
  }

  ctx.globalAlpha = 1;
  ctx.font = '700 28px "Playful Letters", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = shadowColor;
  ctx.fillText('★', 46, height - 58);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('✦', width - 48, height - 62);
}

function drawPlayfulLabel(ctx, label, width, height, fontSize) {
  const colors = ['#ff5e7e', '#1fb6ff', '#30c96b', '#ffbf2f', '#9b73ff', '#ff7b2e'];
  const font = `800 ${fontSize}px "Playful Letters", "CapCut Sans", Arial, sans-serif`;
  ctx.font = font;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  const chars = [...label];
  const widths = chars.map((char) => (char === ' ' ? fontSize * 0.35 : ctx.measureText(char).width));
  const totalWidth = widths.reduce((sum, value) => sum + value, 0) + Math.max(0, chars.length - 1) * 1.5;
  let cursor = (width - totalWidth) / 2;
  const baseline = height / 2 + 4;

  chars.forEach((char, index) => {
    const charWidth = widths[index];
    if (char === ' ') {
      cursor += charWidth;
      return;
    }

    const color = colors[index % colors.length];
    const angle = ((index % 5) - 2) * 0.035;
    const yLift = Math.sin(index * 1.4) * 4;

    ctx.save();
    ctx.translate(cursor + charWidth / 2, baseline + yLift);
    ctx.rotate(angle);
    ctx.font = font;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(34, 45, 64, 0.22)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 4;
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.strokeText(char, -charWidth / 2, 0);
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(28, 55, 74, 0.72)';
    ctx.strokeText(char, -charWidth / 2, 0);
    ctx.fillStyle = color;
    ctx.fillText(char, -charWidth / 2, 0);
    ctx.restore();

    cursor += charWidth + 1.5;
  });
}

function buildOverlayEvents(timeline, assets) {
  const events = [];
  const cycleCount = totalDuration > 55 ? 2 : 1;
  const cycleDuration = totalDuration / cycleCount;
  const timingScale = cycleDuration / 42.96;

  events.push(positionedEvent('title', 0.35 * timingScale, 2.9 * timingScale, 'title', assets, 0));

  const lyricCues = [
    ['dinocho', 0.1, 1.75, 'bottom'],
    ['ojitos', 2.05, 3.15, 'bottom'],
    ['sol', 3.55, 4.25, 'right'],
    ['ventana', 4.25, 5.45, 'bottom'],
    ['colita', 5.88, 6.55, 'left'],
    ['saltito', 6.66, 7.62, 'bottom'],
    ['saluda', 7.92, 8.8, 'bottom'],
    ['palabra', 10.28, 10.98, 'left'],
    ['chiquitita', 10.95, 12.32, 'bottom'],
    ['brillar', 13.42, 14.72, 'right'],
    ['suavecito', 15.48, 16.86, 'bottom'],
    ['cantar', 17.62, 19.18, 'bottom'],
    ['hola', 19.72, 20.55, 'bottom'],
    ['hola', 20.6, 21.18, 'bottom'],
    ['buen-dia', 21.22, 21.92, 'bottom'],
    ['por-favor', 21.88, 23.05, 'bottom'],
    ['gracias', 23.12, 24.22, 'bottom'],
    ['perdon', 24.24, 24.78, 'left'],
    ['permiso', 24.78, 25.58, 'right'],
    ['hasta-luego', 25.66, 26.86, 'bottom'],
    ['buenas-noches', 26.84, 27.86, 'bottom'],
    ['magia', 27.82, 28.72, 'bottom'],
    ['hola', 29.02, 29.88, 'bottom'],
    ['hola', 29.88, 30.52, 'bottom'],
    ['buen-dia', 30.52, 31.12, 'bottom'],
    ['por-favor', 31.08, 32.08, 'bottom'],
    ['gracias', 32.05, 33.18, 'bottom'],
    ['dinocho', 33.38, 34.2, 'left'],
    ['contento', 34.58, 35.92, 'bottom'],
    ['palabras', 35.9, 38.05, 'bottom']
  ];

  for (let cycle = 0; cycle < cycleCount; cycle += 1) {
    const cycleOffset = cycle * cycleDuration;
    for (const [key, cueStart, cueEnd, position] of lyricCues) {
      const start = seconds(cycleOffset + cueStart * timingScale);
      const end = seconds(Math.min(cycleOffset + cueEnd * timingScale, cycleOffset + cycleDuration - 0.12));
      if (start >= totalDuration || end <= start) {
        continue;
      }
      events.push(positionedEvent(key, start, end, position, assets, events.length));
    }
  }

  return events;
}

function event(key, start, end, x, y, assets) {
  const asset = assets.get(key);
  return {
    key,
    asset,
    start: seconds(start),
    end: seconds(end),
    duration: seconds(Math.max(0.2, end - start)),
    x,
    y,
    bounce: 5,
    sway: 2
  };
}

function positionedEvent(key, start, end, position, assets, index) {
  const asset = assets.get(key);
  const { x, y } = overlayPosition(asset, position, index);
  return {
    ...event(key, start, end, x, y, assets),
    bounce: key === 'title' ? 2 : 7,
    sway: key === 'title' ? 0 : 4
  };
}

function overlayPosition(asset, position, index) {
  const bottomY = format.height - asset.height - 50;
  const lowerY = format.height - asset.height - 82;
  const topY = 54;

  if (position === 'title') {
    return { x: 72, y: 62 };
  }

  if (position === 'left') {
    return { x: 84, y: lowerY };
  }

  if (position === 'right') {
    return { x: format.width - asset.width - 84, y: lowerY };
  }

  const stagger = index % 2 === 0 ? -8 : 8;
  return {
    x: Math.round((format.width - asset.width) / 2),
    y: bottomY + stagger
  };
}

async function renderBaseVideo({ scenes, audioPath: selectedAudioPath, outputPath: targetPath, totalDuration: duration }) {
  const filters = [];
  const transitionDuration = 0.42;

  scenes.forEach((scene, index) => {
    const clipDuration = index < scenes.length - 1 ? seconds(scene.duration + transitionDuration) : scene.duration;
    const frames = Math.max(1, Math.round(clipDuration * format.fps));
    const motionExpression = buildMotionExpression(scene.motion, frames);

    filters.push(
      `[${index}:v]` +
      `scale=${format.width}:${format.height}:force_original_aspect_ratio=increase,` +
      `crop=${format.width}:${format.height},setsar=1,` +
      `zoompan=${motionExpression}:d=${frames}:s=${format.width}x${format.height}:fps=${format.fps},` +
      `trim=duration=${clipDuration},setpts=PTS-STARTPTS,settb=AVTB,format=yuv420p` +
      `[v${index}]`
    );
  });

  let previousLabel = 'v0';
  let offset = scenes[0].duration;
  for (let index = 1; index < scenes.length; index += 1) {
    const nextLabel = index === scenes.length - 1 ? 'vx' : `xf${index}`;
    filters.push(
      `[${previousLabel}][v${index}]` +
      `xfade=transition=fade:duration=${transitionDuration}:offset=${seconds(offset)},` +
      'format=yuv420p,settb=AVTB' +
      `[${nextLabel}]`
    );
    previousLabel = nextLabel;
    offset += scenes[index].duration;
  }

  const chorusA = timelineTime(10, 0);
  const chorusB = timelineTime(25, 0);
  const effectEnable = `between(t\\,${chorusA}\\,${timelineTime(15, 4.2)})+between(t\\,${chorusB}\\,${timelineTime(30, 4.1)})`;
  filters.push(
    `[vx]` +
    'eq=contrast=1.055:saturation=1.12:brightness=0.006,' +
    'unsharp=5:5:0.22,' +
    'vignette=angle=PI/22,' +
    `drawbox=x='mod(t*230\\,w+680)-340':y=0:w=78:h=ih:color=white@0.028:t=fill:enable='${effectEnable}',` +
    `drawbox=x=0:y=0:w=iw:h=ih:color=white@0.026:t=fill:enable='lt(mod(t\\,4.652)\\,0.10)',` +
    'format=yuv420p[vbase]'
  );

  const ffmpegArgs = ['-y', '-hide_banner'];
  for (const scene of scenes) {
    ffmpegArgs.push('-i', scene.imagePath);
  }
  ffmpegArgs.push('-i', selectedAudioPath);

  ffmpegArgs.push(
    '-filter_complex',
    filters.join(';'),
    '-map',
    '[vbase]',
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

  console.log(`Renderizando base editorial (${formatDuration(duration)})...`);
  await run(ffmpegPath, ffmpegArgs);
}

async function compositeOverlays({ inputPath, outputPath: targetPath, overlayEvents }) {
  const ffmpegArgs = ['-y', '-hide_banner', '-i', inputPath];
  for (const overlayEvent of overlayEvents) {
    ffmpegArgs.push('-loop', '1', '-t', String(overlayEvent.duration), '-i', overlayEvent.asset.path);
  }

  const filters = ['[0:v]null[v0]'];
  overlayEvents.forEach((overlayEvent, index) => {
    const inputIndex = index + 1;
    const overlayLabel = `ov${index}`;
    const outputLabel = `v${index + 1}`;
    const fade = Math.min(0.22, Math.max(0.08, overlayEvent.duration / 3));
    const fadeOutStart = seconds(Math.max(0.01, overlayEvent.duration - fade));

    filters.push(
      `[${inputIndex}:v]format=rgba,` +
      `fade=t=in:st=0:d=${seconds(fade)}:alpha=1,` +
      `fade=t=out:st=${fadeOutStart}:d=${seconds(fade)}:alpha=1,` +
      `setpts=PTS-STARTPTS+${overlayEvent.start}/TB` +
      `[${overlayLabel}]`
    );

    const xExpression = `'${overlayEvent.x}+${overlayEvent.sway}*sin((t-${overlayEvent.start})*6)'`;
    const yExpression = `'${overlayEvent.y}+18*max(0\\,1-(t-${overlayEvent.start})/0.18)+${overlayEvent.bounce}*sin((t-${overlayEvent.start})*12)'`;
    filters.push(
      `[v${index}][${overlayLabel}]` +
      `overlay=x=${xExpression}:y=${yExpression}:format=auto:eof_action=pass` +
      `[${outputLabel}]`
    );
  });

  const finalLabel = `v${overlayEvents.length}`;
  filters.push(`[${finalLabel}]format=yuv420p[vout]`);
  ffmpegArgs.push(
    '-filter_complex',
    filters.join(';'),
    '-map',
    '[vout]',
    '-map',
    '0:a:0',
    '-c:v',
    'libx264',
    '-preset',
    'medium',
    '-crf',
    format.videoCrf,
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'copy',
    '-movflags',
    '+faststart',
    targetPath
  );

  console.log(`Componiendo placas profesionales (${overlayEvents.length} eventos)...`);
  await run(ffmpegPath, ffmpegArgs);
}

function editorialMotion(index, fallback) {
  const motions = [
    'slowPushIn',
    'slowPanRight',
    'slowPushOut',
    'slowPanLeft',
    'slowTiltDown',
    'slowTiltUp',
    'gentleHold'
  ];
  return motions[index % motions.length] || fallback || 'slowPushIn';
}

function buildMotionExpression(variant, frames) {
  const lastFrame = Math.max(1, frames - 1);
  const zoom = 0.078;
  const maxZoom = seconds(1 + zoom);
  const centerX = "'iw/2-(iw/zoom/2)'";
  const centerY = "'ih/2-(ih/zoom/2)'";

  switch (variant) {
    case 'slowPushOut':
      return `z='${maxZoom}-${zoom}*on/${lastFrame}':x=${centerX}:y=${centerY}`;
    case 'slowPanRight':
      return `z='${maxZoom}':x='(iw-iw/zoom)*on/${lastFrame}':y=${centerY}`;
    case 'slowPanLeft':
      return `z='${maxZoom}':x='(iw-iw/zoom)*(1-on/${lastFrame})':y=${centerY}`;
    case 'slowTiltDown':
      return `z='${maxZoom}':x=${centerX}:y='(ih-ih/zoom)*on/${lastFrame}'`;
    case 'slowTiltUp':
      return `z='${maxZoom}':x=${centerX}:y='(ih-ih/zoom)*(1-on/${lastFrame})'`;
    case 'gentleHold':
      return `z='1.026+0.018*sin(on/${lastFrame}*PI)':x=${centerX}:y=${centerY}`;
    case 'slowPushIn':
    default:
      return `z='1+${zoom}*on/${lastFrame}':x=${centerX}:y=${centerY}`;
  }
}

function timelineTime(sceneNumber, offset = 0) {
  const sceneDuration = totalDuration / scenes.length;
  return seconds((sceneNumber - 1) * sceneDuration + offset);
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

function run(command, commandArgs) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, commandArgs, { stdio: 'inherit', windowsHide: true });
    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) {
        resolve();
        return;
      }
      reject(new Error(`${path.basename(command)} termino con codigo ${code}`));
    });
  });
}

function formatDuration(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const secondsPart = Math.round(totalSeconds % 60).toString().padStart(2, '0');
  return `${minutes}:${secondsPart}`;
}
