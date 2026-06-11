import { existsSync } from 'node:fs';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
import ffmpegPath from 'ffmpeg-static';
import ffprobeStatic from 'ffprobe-static';
import { ROOT_DIR } from './config.mjs';

const projectDir = path.join(ROOT_DIR, 'Videos', 'Dinocho_Compilado_Aventuras_Recientes');
const renderDir = path.join(projectDir, '04_render');
const docsDir = path.join(projectDir, '01_documentos');
const thumbnailDir = path.join(projectDir, '03_assets', 'miniaturas');
const qaDir = path.join(renderDir, 'qa_render');
const outputPath = path.join(renderDir, 'dinocho_compilado_aventuras_recientes.mp4');
const previewPath = path.join(renderDir, 'dinocho_compilado_aventuras_recientes_preview.jpg');
const thumbnailPath = path.join(thumbnailDir, 'miniatura_compilado_aventuras_recientes.jpg');
const manifestPath = path.join(renderDir, 'compilado_aventuras_recientes_manifest.json');
const youtubePackPath = path.join(docsDir, 'youtube_pack.md');

const clips = [
  {
    title: 'Dinocho y las Palabras Mágicas',
    youtubeId: 'PmqiarHqR-0',
    publishedAt: '2026-06-05T03:48:10Z',
    sourceNote: 'Version base sin cierre/avatar final repetido.',
    file: 'Videos/Dinocho_Palabras_Magicas/04_render/dinocho_palabras_magicas_calmado_hola_gracias.mp4'
  },
  {
    title: 'Dinocho Apaga la Pantalla',
    youtubeId: '2jDHc_et6TQ',
    publishedAt: '2026-06-03T17:01:14Z',
    sourceNote: 'Version base sin cierre/avatar final repetido.',
    file: 'Videos/Dinocho_Apaga_la_Pantalla/04_render/dinocho_apaga_la_pantalla.mp4'
  },
  {
    title: 'Dinocho y las Banderas del Mundo',
    youtubeId: 'n5OtEjMvGsw',
    publishedAt: '2026-06-06T23:30:28Z',
    sourceNote: 'Version base sin cierre/avatar final repetido.',
    file: 'Videos/Dinocho_y_las_Banderas_del_Mundo/04_render/dinocho_y_las_banderas_del_mundo.mp4'
  },
  {
    title: 'Dinocho viaja por el mundo',
    youtubeId: 'VaYUSx6UAjI',
    publishedAt: '2026-06-07T11:35:12Z',
    sourceNote: 'Version base sin cierre/avatar final repetido.',
    file: 'Videos/Dinocho_Viaja_por_el_Mundo/04_render/dinocho_viaja_por_el_mundo.mp4'
  },
  {
    title: 'Cierre Padres en Acción',
    sourceNote: 'Cierre/avatar del canal agregado una sola vez al final del compilado.',
    file: 'Canal/01_branding/outro/outro_dinocho_heygen_aprobado_16x9_suscribete_estrellas_megusta.mp4'
  }
].map((clip) => ({
  ...clip,
  abs: path.join(ROOT_DIR, clip.file)
}));

for (const clip of clips) {
  if (!existsSync(clip.abs)) {
    throw new Error(`No encontre el clip requerido: ${clip.abs}`);
  }
}

await mkdir(renderDir, { recursive: true });
await mkdir(docsDir, { recursive: true });
await mkdir(thumbnailDir, { recursive: true });
await mkdir(qaDir, { recursive: true });

const inputArgs = clips.flatMap((clip) => ['-i', clip.abs]);
const filterParts = [];

clips.forEach((_, index) => {
  filterParts.push(
    `[${index}:v]scale=1920:1080:force_original_aspect_ratio=decrease,` +
      'pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0x10151f,' +
      'setsar=1,fps=30,format=yuv420p' +
      `[v${index}]`
  );
  filterParts.push(
    `[${index}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,` +
      'loudnorm=I=-16:TP=-1.5:LRA=11' +
      `[a${index}]`
  );
});

const concatInputs = clips.map((_, index) => `[v${index}][a${index}]`).join('');
filterParts.push(`${concatInputs}concat=n=${clips.length}:v=1:a=1[v][a]`);

console.log(`Renderizando compilado: ${path.relative(ROOT_DIR, outputPath)}`);

await run(ffmpegPath, [
  '-y',
  '-hide_banner',
  ...inputArgs,
  '-filter_complex',
  filterParts.join(';'),
  '-map',
  '[v]',
  '-map',
  '[a]',
  '-c:v',
  'libx264',
  '-preset',
  'veryfast',
  '-crf',
  '18',
  '-c:a',
  'aac',
  '-b:a',
  '192k',
  '-ar',
  '48000',
  '-movflags',
  '+faststart',
  outputPath
]);

const durations = [];
let cursor = 0;
for (const clip of clips) {
  const duration = await probeDuration(clip.abs);
  durations.push({
    title: clip.title,
    youtubeId: clip.youtubeId || null,
    publishedAt: clip.publishedAt || null,
    sourceNote: clip.sourceNote || null,
    file: clip.file,
    start: formatTime(cursor),
    durationSeconds: Number(duration.toFixed(2))
  });
  cursor += duration;
}

await renderStill(outputPath, previewPath, '12');
await renderStill(outputPath, thumbnailPath, '12');
await renderContactSheet(outputPath, durations);

const outputDuration = await probeDuration(outputPath);
const info = await stat(outputPath);
const manifest = {
  ok: true,
  referenceVideo: {
    id: '1mOlzaZ2QdM',
    title: 'Las Aventuras de Dinocho | Compilado de Canciones Infantiles',
    publishedAt: '2026-06-02T12:13:45Z'
  },
  selectionRule: 'Videos largos subidos despues del compilado de referencia; Shorts excluidos; version privada duplicada de Palabras Magicas excluida; Palabras Magicas abre el compilado por decision editorial; cierres/avatar por video excluidos y cierre del canal agregado una sola vez al final.',
  output: path.relative(ROOT_DIR, outputPath),
  preview: path.relative(ROOT_DIR, previewPath),
  thumbnail: path.relative(ROOT_DIR, thumbnailPath),
  contactSheet: path.relative(ROOT_DIR, path.join(qaDir, 'contact_sheet_compilado_aventuras_recientes.jpg')),
  duration: formatTime(outputDuration),
  durationSeconds: Number(outputDuration.toFixed(2)),
  bytes: info.size,
  clips: durations
};

await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
await writeFile(youtubePackPath, buildYoutubePack(durations, manifest), 'utf8');

console.log(JSON.stringify(manifest, null, 2));

function buildYoutubePack(items, manifest) {
  const chapters = items
    .filter((item) => item.title !== 'Cierre Padres en Acción')
    .map((item) => `${item.start} ${item.title}`)
    .join('\n');

  return `# YouTube Pack - Compilado Aventuras de Dinocho\n\n` +
    `## Título recomendado\n\n` +
    `Las Nuevas Aventuras de Dinocho | Compilado de Canciones Infantiles\n\n` +
    `## Alternativas\n\n` +
    `- Dinocho Compilado de Aventuras | Pantallas, Palabras Mágicas, Banderas y Viajes\n` +
    `- Dinocho canta y aprende | Compilado infantil de aventuras\n` +
    `- Dinocho: canciones nuevas para niños | Compilado infantil\n\n` +
    `## Descripción\n\n` +
    `Un nuevo compilado de aventuras de Dinocho con canciones infantiles para aprender jugando: usar palabras mágicas, apagar la pantalla, conocer banderas del mundo y viajar por lugares increíbles.\n\n` +
    `En este compilado:\n` +
    `- Canciones infantiles con Dinocho\n` +
    `- Hábitos saludables y tiempo de pantallas\n` +
    `- Buenos modales: hola y gracias\n` +
    `- Banderas y culturas del mundo\n` +
    `- Viajes, curiosidad y cuidado del planeta\n\n` +
    `Momentos:\n${chapters}\n\n` +
    `Suscríbete a Padres en Acción para más canciones, cuentos y aventuras para niños que aprenden jugando.\n\n` +
    `#Dinocho #CancionesInfantiles #VideosParaNiños\n\n` +
    `## Tags sugeridos\n\n` +
    `Dinocho, canciones infantiles, compilado infantil, videos para niños, aprender jugando, Padres en Acción, aventuras de Dinocho, canciones para preescolar, buenos modales para niños, tiempo de pantallas, banderas del mundo para niños, viajar por el mundo para niños\n\n` +
    `## Archivo\n\n` +
    `Video: ${manifest.output}\n\n` +
    `Miniatura: ${manifest.thumbnail}\n\n`;
}

async function renderStill(videoPath, outputPath, at) {
  await run(ffmpegPath, [
    '-y',
    '-ss',
    at,
    '-i',
    videoPath,
    '-frames:v',
    '1',
    '-update',
    '1',
    '-q:v',
    '2',
    outputPath
  ]);
}

async function renderContactSheet(videoPath, items) {
  const points = items
    .filter((item) => item.title !== 'Cierre Padres en Acción')
    .flatMap((item) => {
      const start = parseTime(item.start);
      return [
        { at: start + 6, label: `${item.start.replaceAll(':', '')}_${slug(item.title)}_inicio` },
        { at: start + Math.max(10, item.durationSeconds * 0.58), label: `${item.start.replaceAll(':', '')}_${slug(item.title)}_medio` }
      ];
    });

  const framePaths = [];
  for (const point of points) {
    const framePath = path.join(qaDir, `${point.label}.jpg`);
    await run(ffmpegPath, [
      '-y',
      '-hide_banner',
      '-loglevel',
      'error',
      '-ss',
      String(Math.max(0, point.at.toFixed(2))),
      '-i',
      videoPath,
      '-frames:v',
      '1',
      '-vf',
      'scale=430:-1',
      framePath
    ]);
    framePaths.push(framePath);
  }

  const sheetPath = path.join(qaDir, 'contact_sheet_compilado_aventuras_recientes.jpg');
  const magick = 'C:\\Program Files\\ImageMagick-7.1.2-Q16-HDRI\\magick.exe';
  if (existsSync(magick) && framePaths.length) {
    await run(magick, [
      'montage',
      ...framePaths,
      '-label',
      '%t',
      '-background',
      'white',
      '-fill',
      '#222222',
      '-pointsize',
      '18',
      '-geometry',
      '+12+30',
      '-tile',
      '2x',
      sheetPath
    ]);
  }
}

async function probeDuration(filePath) {
  const output = await run(ffprobeStatic.path, [
    '-v',
    'error',
    '-show_entries',
    'format=duration',
    '-of',
    'default=noprint_wrappers=1:nokey=1',
    filePath
  ], { capture: true });

  return Number.parseFloat(output.trim());
}

function formatTime(totalSeconds) {
  const seconds = Math.floor(totalSeconds % 60);
  const minutes = Math.floor((totalSeconds / 60) % 60);
  const hours = Math.floor(totalSeconds / 3600);
  const parts = hours > 0
    ? [hours, minutes, seconds]
    : [minutes, seconds];
  return parts.map((value) => String(value).padStart(2, '0')).join(':');
}

function parseTime(value) {
  const parts = value.split(':').map(Number);
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  return parts[0] * 60 + parts[1];
}

function slug(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

async function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: ROOT_DIR,
      stdio: options.capture ? ['ignore', 'pipe', 'pipe'] : 'inherit'
    });
    let stdout = '';
    let stderr = '';

    if (options.capture) {
      child.stdout.on('data', (chunk) => {
        stdout += chunk;
      });
      child.stderr.on('data', (chunk) => {
        stderr += chunk;
      });
    }

    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) {
        resolve(stdout);
        return;
      }
      reject(new Error(`${path.basename(command)} salio con codigo ${code}\n${stderr}`));
    });
  });
}
