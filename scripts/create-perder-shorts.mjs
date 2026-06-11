import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createCanvas, loadImage } from 'canvas';
import ffmpegPath from 'ffmpeg-static';
import ffprobeStatic from 'ffprobe-static';
import { loadProject, projectPath } from './config.mjs';

const WIDTH = 1080;
const HEIGHT = 1920;
const project = await loadProject('Videos/Dinocho_Aprende_a_Perder');
const sourceVideo = projectPath(
  project.projectDir,
  project.config.finalOutput || project.config.output
);

if (!existsSync(sourceVideo)) {
  throw new Error(`No encontre el video fuente: ${sourceVideo}`);
}

const shortsDir = path.join(project.projectDir, '05_shorts');
const renderDir = path.join(shortsDir, 'render');
const previewDir = path.join(shortsDir, 'previews');
const overlayDir = path.join(shortsDir, 'overlays');
const thumbnailDir = path.join(project.projectDir, '03_assets', 'miniaturas');

await mkdir(renderDir, { recursive: true });
await mkdir(previewDir, { recursive: true });
await mkdir(overlayDir, { recursive: true });
await mkdir(thumbnailDir, { recursive: true });

const shorts = [
  {
    id: 'short_01',
    start: 37,
    duration: 15,
    output: '05_shorts/render/short_01_123_respiro.mp4',
    preview: '05_shorts/previews/short_01_123_respiro.jpg',
    overlay: '05_shorts/overlays/short_01_123_respiro_overlay.png',
    thumbnail: '03_assets/miniaturas/miniatura_short_01_123_respiro.jpg',
    thumbnailScene: '03_assets/imagenes/14_pancita_roja_close.png',
    top: 'CUANDO PIERDO',
    middle: '1 2 3 RESPIRO',
    bottom: 'calmo mi pancita',
    slug: 'dinocho-short-123-respiro',
    title: '1 2 3 respiro | Dinocho Aprende a Perder #Shorts',
    description:
      'Dinocho pierde, siente enojo en la pancita y aprende una herramienta simple: respirar contando 1, 2, 3.\n\nUn Short infantil para acompañar la frustración, nombrar lo que sentimos y volver a intentar con calma.\n\nSuscríbete a Padres en Acción para más canciones infantiles, cuentos y aventuras para crecer jugando.\n\n#Shorts #Dinocho #AprenderAPerder #CancionesInfantiles #EducacionEmocional',
    tags: [
      'shorts',
      'Dinocho',
      'aprender a perder',
      '1 2 3 respiro',
      'frustración infantil',
      'manejo del enojo',
      'canciones infantiles',
      'educación emocional',
      'videos para niños',
      'Padres en Acción'
    ],
    idea:
      'Gancho emocional: Dinocho pierde, siente la pancita roja y aparece una herramienta breve y repetible.'
  },
  {
    id: 'short_02',
    start: 154,
    duration: 15,
    output: '05_shorts/render/short_02_vuelvo_a_intentar.mp4',
    preview: '05_shorts/previews/short_02_vuelvo_a_intentar.jpg',
    overlay: '05_shorts/overlays/short_02_vuelvo_a_intentar_overlay.png',
    thumbnail: '03_assets/miniaturas/miniatura_short_02_vuelvo_a_intentar.jpg',
    thumbnailScene: '03_assets/imagenes/11_torre_tambalea.png',
    top: 'SI LA TORRE CAE',
    middle: 'VUELVO A INTENTAR',
    bottom: 'jugar es aprender',
    slug: 'dinocho-short-vuelvo-a-intentar',
    title: 'Vuelvo a intentar | Dinocho Aprende a Perder #Shorts',
    description:
      'Cuando la torre cae, Dinocho aprende que perder no es el final: puede respirar, volver a armar y seguir jugando.\n\nUn Short infantil sobre frustración, paciencia y volver a intentar.\n\nSuscríbete a Padres en Acción para más canciones infantiles, cuentos y aventuras para crecer jugando.\n\n#Shorts #Dinocho #VolverAIntentar #AprenderAPerder #CancionesInfantiles',
    tags: [
      'shorts',
      'Dinocho',
      'volver a intentar',
      'aprender a perder',
      'paciencia para niños',
      'frustración infantil',
      'canciones infantiles',
      'educación emocional infantil',
      'videos para niños',
      'Padres en Acción'
    ],
    idea:
      'Resolución clara: la torre cae, pero Dinocho vuelve a intentarlo y transforma perder en aprendizaje.'
  }
];

const results = [];

for (const short of shorts) {
  const overlayPath = projectPath(project.projectDir, short.overlay);
  const outputPath = projectPath(project.projectDir, short.output);
  const previewPath = projectPath(project.projectDir, short.preview);
  const thumbnailPath = projectPath(project.projectDir, short.thumbnail);

  await writeFile(overlayPath, drawOverlay(short).toBuffer('image/png'));
  await writeShortThumbnail(short, thumbnailPath);
  await renderShort({ short, sourceVideo, overlayPath, outputPath });
  await renderPreview({ outputPath, previewPath });
  await writeConfig(short);

  const fileInfo = await stat(outputPath);
  const duration = await probeDuration(outputPath);
  results.push({
    id: short.id,
    output: outputPath,
    preview: previewPath,
    thumbnail: thumbnailPath,
    start: short.start,
    duration,
    bytes: fileInfo.size
  });
}

async function writeShortThumbnail(short, outputPath) {
  const scene = await loadImage(projectPath(project.projectDir, short.thumbnailScene));
  const canvas = createCanvas(1280, 720);
  const ctx = canvas.getContext('2d');

  drawCover(ctx, scene, 1280, 720);

  const shade = ctx.createLinearGradient(0, 0, 1280, 720);
  shade.addColorStop(0, 'rgba(255, 230, 130, 0.10)');
  shade.addColorStop(0.55, 'rgba(255,255,255,0.02)');
  shade.addColorStop(1, 'rgba(20, 30, 45, 0.26)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 1280, 720);

  ctx.save();
  ctx.shadowColor = 'rgba(20,30,45,0.34)';
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 7;
  ctx.fillStyle = 'rgba(255, 247, 214, 0.94)';
  roundRect(ctx, 34, 24, 640, 176, 38);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#ffffff';
  roundRect(ctx, 34, 24, 640, 176, 38);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = fitFont(ctx, short.top, 54, 560, 'Arial');
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#ffffff';
  ctx.strokeText(short.top, 72, 96);
  ctx.fillStyle = '#243042';
  ctx.fillText(short.top, 72, 96);
  ctx.font = fitFont(ctx, short.middle, 50, 540, 'Arial');
  ctx.lineWidth = 7;
  ctx.strokeStyle = 'rgba(35,48,72,0.55)';
  ctx.strokeText(short.middle, 72, 166);
  ctx.fillStyle = short.id === 'short_02' ? '#ff6860' : '#2fb8d8';
  ctx.fillText(short.middle, 72, 166);
  ctx.restore();

  ctx.save();
  ctx.shadowColor = 'rgba(20,30,45,0.3)';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#6cc84f';
  roundRect(ctx, 760, 590, 450, 78, 39);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#ffffff';
  roundRect(ctx, 760, 590, 450, 78, 39);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = fitFont(ctx, 'CANCIÓN INFANTIL', 38, 370, 'Arial');
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(35,48,72,0.45)';
  ctx.strokeText('CANCIÓN INFANTIL', 985, 632);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('CANCIÓN INFANTIL', 985, 632);
  ctx.restore();

  star(ctx, 690, 112, 38, '#ffde4d');
  star(ctx, 1190, 500, 32, '#ffde4d');
  star(ctx, 102, 614, 28, '#ffffff');

  let quality = 0.92;
  let buffer = canvas.toBuffer('image/jpeg', { quality, progressive: true, chromaSubsampling: false });
  while (buffer.length > 1_900_000 && quality > 0.74) {
    quality -= 0.04;
    buffer = canvas.toBuffer('image/jpeg', { quality, progressive: true, chromaSubsampling: false });
  }

  await writeFile(outputPath, buffer);
}

function drawCover(ctx, image, width, height) {
  const scale = Math.max(width / image.width, height / image.height);
  const scaledWidth = image.width * scale;
  const scaledHeight = image.height * scale;
  const dx = (width - scaledWidth) / 2;
  const dy = (height - scaledHeight) / 2;
  ctx.drawImage(image, dx, dy, scaledWidth, scaledHeight);
}

await writePack();

console.log(JSON.stringify({ ok: true, sourceVideo, results }, null, 2));

function drawOverlay(short) {
  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext('2d');

  drawTopRibbon(ctx, short.top);
  drawMiddleBadge(ctx, short.middle);
  drawBottomRibbon(ctx, short.bottom);
  drawSparkles(ctx);

  return canvas;
}

function drawTopRibbon(ctx, text) {
  ctx.save();
  ctx.shadowColor = 'rgba(20, 30, 45, 0.32)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 9;
  ctx.fillStyle = 'rgba(255, 244, 196, 0.95)';
  roundRect(ctx, 70, 76, 940, 172, 58);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#ffffff';
  roundRect(ctx, 70, 76, 940, 172, 58);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = fitFont(ctx, text, 78, 800, 'Arial');
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#ffffff';
  ctx.strokeText(text, WIDTH / 2, 164);
  ctx.fillStyle = '#243042';
  ctx.fillText(text, WIDTH / 2, 164);
  ctx.restore();
}

function drawMiddleBadge(ctx, text) {
  ctx.save();
  ctx.translate(WIDTH / 2, 412);
  ctx.shadowColor = 'rgba(20, 30, 45, 0.34)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = '#67c7eb';
  roundRect(ctx, -430, -70, 860, 140, 70);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#ffffff';
  roundRect(ctx, -430, -70, 860, 140, 70);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = fitFont(ctx, text, 70, 735, 'Arial');
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(35,48,72,0.52)';
  ctx.strokeText(text, 0, 4);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, 0, 4);
  ctx.restore();
}

function drawBottomRibbon(ctx, text) {
  ctx.save();
  ctx.shadowColor = 'rgba(20, 30, 45, 0.34)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 9;
  ctx.fillStyle = '#6cc84f';
  roundRect(ctx, 82, 1630, 916, 132, 66);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#ffffff';
  roundRect(ctx, 82, 1630, 916, 132, 66);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = fitFont(ctx, text, 58, 740, 'Arial');
  ctx.lineWidth = 7;
  ctx.strokeStyle = 'rgba(35,48,72,0.42)';
  ctx.strokeText(text, WIDTH / 2, 1698);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, WIDTH / 2, 1698);
  ctx.restore();
}

function drawSparkles(ctx) {
  const stars = [
    [108, 300, 34, '#ffde4d'],
    [968, 300, 30, '#ffde4d'],
    [126, 1518, 36, '#ffffff'],
    [940, 1508, 42, '#ffde4d'],
    [540, 1810, 28, '#ffffff']
  ];

  ctx.save();
  ctx.shadowColor = 'rgba(35,48,72,0.24)';
  ctx.shadowBlur = 12;
  for (const [x, y, radius, color] of stars) {
    star(ctx, x, y, radius, color);
  }
  ctx.restore();
}

function fitFont(ctx, text, maxSize, maxWidth, family) {
  let size = maxSize;
  do {
    ctx.font = `900 ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) {
      return ctx.font;
    }
    size -= 2;
  } while (size > 30);

  return ctx.font;
}

function roundRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function star(ctx, x, y, radius, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let point = 0; point < 10; point += 1) {
    const currentRadius = point % 2 === 0 ? radius : radius * 0.43;
    const angle = -Math.PI / 2 + point * Math.PI / 5;
    const px = Math.cos(angle) * currentRadius;
    const py = Math.sin(angle) * currentRadius;
    if (point === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

async function renderShort({ short, sourceVideo, overlayPath, outputPath }) {
  const filter = [
    '[0:v]split=2[bg][fg]',
    '[bg]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,gblur=sigma=26,eq=brightness=-0.07:saturation=1.18[bgv]',
    '[fg]scale=1080:-2[fgv]',
    '[bgv][fgv]overlay=(W-w)/2:(H-h)/2[base]',
    '[base][1:v]overlay=0:0,setsar=1,format=yuv420p[v]'
  ].join(';');

  await run(ffmpegPath, [
    '-y',
    '-ss', `${short.start}`,
    '-t', `${short.duration}`,
    '-i', sourceVideo,
    '-i', overlayPath,
    '-filter_complex', filter,
    '-map', '[v]',
    '-map', '0:a:0',
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '18',
    '-r', '30',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-ar', '48000',
    '-movflags', '+faststart',
    outputPath
  ]);
}

async function renderPreview({ outputPath, previewPath }) {
  await run(ffmpegPath, [
    '-y',
    '-ss', '1',
    '-i', outputPath,
    '-frames:v', '1',
    '-update', '1',
    '-q:v', '2',
    previewPath
  ]);
}

async function probeDuration(filePath) {
  const output = await run(ffprobeStatic.path, [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'default=nw=1:nk=1',
    filePath
  ], { capture: true });

  return Number.parseFloat(Number.parseFloat(output.trim()).toFixed(3));
}

async function writeConfig(short) {
  const config = {
    slug: short.slug,
    title: short.title,
    description: short.description,
    tags: short.tags,
    categoryId: '27',
    privacyStatus: 'public',
    madeForKids: true,
    language: 'es',
    thumbnail: short.thumbnail,
    output: short.output,
    source: project.config.finalOutput || project.config.output,
    shortTiming: {
      startSeconds: short.start,
      durationSeconds: short.duration,
      idea: short.idea
    }
  };

  await writeFile(
    path.join(shortsDir, `${short.id}.config.json`),
    `${JSON.stringify(config, null, 2)}\n`,
    'utf8'
  );
}

async function writePack() {
  const lines = [
    '# Shorts Pack - Dinocho Aprende a Perder',
    '',
    `Fuente: \`${project.config.finalOutput || project.config.output}\``,
    '',
    ...shorts.flatMap((short, index) => [
      `## Short ${index + 1}`,
      '',
      `**Archivo:** \`${short.output}\``,
      '',
      `**Preview:** \`${short.preview}\``,
      '',
      `**Título:** ${short.title}`,
      '',
      `**Timing:** ${formatTime(short.start)} a ${formatTime(short.start + short.duration)}`,
      '',
      `**Idea:** ${short.idea}`,
      '',
      '**Descripción:**',
      '',
      short.description,
      ''
    ])
  ];

  await writeFile(path.join(shortsDir, 'shorts_pack.md'), `${lines.join('\n')}\n`, 'utf8');
}

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';
    const child = spawn(command, args, { stdio: options.capture ? ['ignore', 'pipe', 'pipe'] : ['ignore', 'pipe', 'pipe'] });

    child.stdout.on('data', (data) => {
      stdout += data.toString();
      if (!options.capture) process.stdout.write(data);
    });

    child.stderr.on('data', (data) => {
      stderr += data.toString();
      if (!options.capture) process.stderr.write(data);
    });

    child.on('error', reject);
    child.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`${path.basename(command)} salio con codigo ${code}\n${stderr}`));
        return;
      }
      resolve(options.capture ? stdout : undefined);
    });
  });
}
