import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createCanvas, loadImage } from 'canvas';
import ffmpegPath from 'ffmpeg-static';
import ffprobeStatic from 'ffprobe-static';
import { ROOT_DIR, loadProject, projectPath } from './config.mjs';

const project = await loadProject('Videos/Dinocho_Aprende_a_Perder');
const sourceVideo = projectPath(project.projectDir, project.config.finalOutput || project.config.output);
const shortsEndcardImage = path.join(
  ROOT_DIR,
  'Canal',
  '01_branding',
  'shorts',
  'shorts_endcard_logo_suscribete_1080x1920.png'
);
const shortsEndcardVideo = path.join(
  ROOT_DIR,
  'Canal',
  '01_branding',
  'shorts',
  'shorts_endcard_logo_suscribete_4s.mp4'
);

if (!existsSync(sourceVideo)) throw new Error(`No encontre el video fuente: ${sourceVideo}`);
if (!existsSync(shortsEndcardImage)) {
  throw new Error(`No encontre la placa final de Shorts: ${shortsEndcardImage}. Ejecuta npm.cmd run branding:shorts:endcard.`);
}

const shortsDir = path.join(project.projectDir, '05_shorts');
const renderDir = path.join(shortsDir, 'render');
const previewDir = path.join(shortsDir, 'previews');
const tmpDir = path.join(shortsDir, 'tmp');
const thumbnailDir = path.join(project.projectDir, '03_assets', 'miniaturas');

await mkdir(renderDir, { recursive: true });
await mkdir(previewDir, { recursive: true });
await mkdir(tmpDir, { recursive: true });
await mkdir(thumbnailDir, { recursive: true });

const shorts = [
  {
    id: 'short_01',
    start: 37,
    contentDuration: 15,
    output: '05_shorts/render/short_01_123_respiro_limpio_con_saludo.mp4',
    preview: '05_shorts/previews/short_01_123_respiro_limpio_con_saludo.jpg',
    thumbnail: '03_assets/miniaturas/miniatura_short_01_123_respiro.jpg',
    thumbnailScene: '03_assets/imagenes/14_pancita_roja_close.png',
    top: 'CUANDO PIERDO',
    middle: '1 2 3 RESPIRO',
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
    idea: 'Gancho emocional limpio: Dinocho pierde, siente la pancita roja y respira sin carteles superpuestos.'
  },
  {
    id: 'short_02',
    start: 154,
    contentDuration: 15,
    output: '05_shorts/render/short_02_vuelvo_a_intentar_limpio_con_saludo.mp4',
    preview: '05_shorts/previews/short_02_vuelvo_a_intentar_limpio_con_saludo.jpg',
    thumbnail: '03_assets/miniaturas/miniatura_short_02_vuelvo_a_intentar.jpg',
    thumbnailScene: '03_assets/imagenes/11_torre_tambalea.png',
    top: 'SI LA TORRE CAE',
    middle: 'VUELVO A INTENTAR',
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
    idea: 'Resolución limpia: la torre cae, Dinocho vuelve a intentarlo y cierra saludando.'
  }
];

await renderShortsEndcardVideo();

const outroDuration = await probeDuration(shortsEndcardVideo);
const results = [];

for (const short of shorts) {
  const mainPath = path.join(tmpDir, `${short.id}_main_limpio.mp4`);
  const concatListPath = path.join(tmpDir, `${short.id}_concat.txt`);
  const outputPath = projectPath(project.projectDir, short.output);
  const previewPath = projectPath(project.projectDir, short.preview);
  const thumbnailPath = projectPath(project.projectDir, short.thumbnail);

  await renderMainSegment({ short, outputPath: mainPath });
  await writeFile(
    concatListPath,
    [
      `file '${slash(mainPath)}'`,
      `file '${slash(shortsEndcardVideo)}'`
    ].join('\n') + '\n',
    'utf8'
  );
  await concatVideos({ concatListPath, outputPath });
  await renderPreview({ outputPath, previewPath });
  await writeShortThumbnail(short, thumbnailPath);
  await writeConfig(short, outroDuration);

  const fileInfo = await stat(outputPath);
  results.push({
    id: short.id,
    output: outputPath,
    preview: previewPath,
    thumbnail: thumbnailPath,
    contentStart: short.start,
    duration: await probeDuration(outputPath),
    bytes: fileInfo.size
  });
}

await writePack(outroDuration);
console.log(JSON.stringify({ ok: true, sourceVideo, shortsEndcardImage, shortsEndcardVideo, results }, null, 2));

async function renderShortsEndcardVideo() {
  await run(ffmpegPath, [
    '-y',
    '-loop', '1',
    '-framerate', '30',
    '-i', shortsEndcardImage,
    '-f', 'lavfi',
    '-t', '4',
    '-i', 'anullsrc=channel_layout=stereo:sample_rate=48000',
    '-t', '4',
    '-filter_complex',
    '[0:v]scale=1080:1920,setsar=1,format=yuv420p[v]',
    '-map', '[v]',
    '-map', '1:a:0',
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '18',
    '-r', '30',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-ar', '48000',
    '-movflags', '+faststart',
    shortsEndcardVideo
  ]);
}

async function renderMainSegment({ short, outputPath }) {
  const filter = [
    '[0:v]split=2[bg][fg]',
    '[bg]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,gblur=sigma=26,eq=brightness=-0.07:saturation=1.14[bgv]',
    '[fg]scale=1080:-2[fgv]',
    '[bgv][fgv]overlay=(W-w)/2:(H-h)/2,setsar=1,format=yuv420p[v]'
  ].join(';');

  await run(ffmpegPath, [
    '-y',
    '-ss', `${short.start}`,
    '-t', `${short.contentDuration}`,
    '-i', sourceVideo,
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

async function concatVideos({ concatListPath, outputPath }) {
  await run(ffmpegPath, [
    '-y',
    '-f', 'concat',
    '-safe', '0',
    '-i', concatListPath,
    '-c', 'copy',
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

async function writeConfig(short, outroDuration) {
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
    channelOutro: {
      enabled: true,
      image: path.relative(project.projectDir, shortsEndcardImage).replaceAll('\\', '/'),
      video: path.relative(project.projectDir, shortsEndcardVideo).replaceAll('\\', '/'),
      note: 'Cierre vertical estándar de Shorts: placa con logo del canal y Suscríbete; no usa el video final/outro largo.'
    },
    shortTiming: {
      startSeconds: short.start,
      contentDurationSeconds: short.contentDuration,
      outroDurationSeconds: Number(outroDuration.toFixed(3)),
      idea: short.idea
    },
    replacesPrivateVideoIds: short.id === 'short_01' ? ['dnLb9nP073M'] : ['flQoViU6HdQ']
  };

  await writeFile(path.join(shortsDir, `${short.id}.config.json`), `${JSON.stringify(config, null, 2)}\n`, 'utf8');
}

async function writePack(outroDuration) {
  const lines = [
    '# Shorts Pack - Dinocho Aprende a Perder',
    '',
    `Fuente: \`${project.config.finalOutput || project.config.output}\``,
    `Placa final Shorts: \`${path.relative(project.projectDir, shortsEndcardImage).replaceAll('\\', '/')}\``,
    '',
    'Nota: versiones limpias sin carteles superpuestos durante el contenido; cierre con placa del canal y Suscríbete, sin usar el video final.',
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
      `**Timing:** ${formatTime(short.start)} a ${formatTime(short.start + short.contentDuration)} + ${outroDuration.toFixed(1)}s de saludo final`,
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

async function probeDuration(filePath) {
  const output = await run(ffprobeStatic.path, [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'default=nw=1:nk=1',
    filePath
  ], { capture: true });
  return Number.parseFloat(Number.parseFloat(output.trim()).toFixed(3));
}

function drawCover(ctx, image, width, height) {
  const scale = Math.max(width / image.width, height / image.height);
  const scaledWidth = image.width * scale;
  const scaledHeight = image.height * scale;
  ctx.drawImage(image, (width - scaledWidth) / 2, (height - scaledHeight) / 2, scaledWidth, scaledHeight);
}

function fitFont(ctx, text, maxSize, maxWidth, family) {
  let size = maxSize;
  do {
    ctx.font = `900 ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) return ctx.font;
    size -= 2;
  } while (size > 28);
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

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function slash(filePath) {
  return path.resolve(filePath).replaceAll('\\', '/');
}

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';
    const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'] });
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
