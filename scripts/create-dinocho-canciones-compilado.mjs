import { existsSync } from 'node:fs';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
import ffmpegPath from 'ffmpeg-static';
import ffprobeStatic from 'ffprobe-static';
import { ROOT_DIR } from './config.mjs';

const projectDir = path.join(ROOT_DIR, 'Videos', 'Dinocho_Compilado_Canciones');
const renderDir = path.join(projectDir, '04_render');
const docsDir = path.join(projectDir, '01_documentos');
const thumbnailDir = path.join(projectDir, '03_assets', 'miniaturas');
const outputPath = path.join(renderDir, 'dinocho_compilado_canciones_con_audio.mp4');
const previewPath = path.join(renderDir, 'dinocho_compilado_canciones_preview.jpg');
const thumbnailPath = path.join(thumbnailDir, 'miniatura_compilado_canciones.jpg');
const manifestPath = path.join(renderDir, 'compilado_manifest.json');
const youtubePackPath = path.join(docsDir, 'youtube_pack.md');

const clips = [
  {
    title: 'Dinocho Va a la Escuela',
    file: 'Videos/Dinocho_Va_a_la_Escuela/04_render/dinocho_va_a_la_escuela.mp4'
  },
  {
    title: 'Dinocho Tiene Miedo a la Oscuridad',
    file: 'Videos/Dinocho_Tiene_Miedo_a_la_Oscuridad/04_render/dinocho_miedo_oscuridad_canvas_efectos.mp4'
  },
  {
    title: 'Dinocho Aprende a Perder',
    file: 'Videos/Dinocho_Aprende_a_Perder/04_render/dinocho_aprende_a_perder_v2.mp4'
  },
  {
    title: 'Dinocho Aprende a Compartir',
    file: 'Videos/Dinocho_Aprende_a_Compartir/04_render/dinocho_aprende_a_compartir_con_clips.mp4'
  },
  {
    title: 'Cierre Padres en Acción',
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

const inputArgs = clips.flatMap((clip) => ['-i', clip.abs]);
const filterParts = [];

clips.forEach((_, index) => {
  filterParts.push(
    `[${index}:v]scale=1920:1080:force_original_aspect_ratio=decrease,` +
      'pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0x111111,' +
      'setsar=1,fps=30,format=yuv420p' +
      `[v${index}]`
  );
  filterParts.push(
    `[${index}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo` +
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

await renderStill(outputPath, previewPath, '12');
await renderStill(outputPath, thumbnailPath, '12');

const durations = [];
let cursor = 0;
for (const clip of clips) {
  const duration = await probeDuration(clip.abs);
  durations.push({
    title: clip.title,
    file: clip.file,
    start: formatTime(cursor),
    durationSeconds: Number(duration.toFixed(2))
  });
  cursor += duration;
}

const outputDuration = await probeDuration(outputPath);
const info = await stat(outputPath);
const manifest = {
  ok: true,
  output: path.relative(ROOT_DIR, outputPath),
  preview: path.relative(ROOT_DIR, previewPath),
  thumbnail: path.relative(ROOT_DIR, thumbnailPath),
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

  return `# YouTube Pack - Compilado Dinocho\n\n` +
    `## Título recomendado\n\n` +
    `Dinocho Compilado de Canciones | Escuela, Miedo, Perder y Compartir\n\n` +
    `## Descripción\n\n` +
    `Un compilado de canciones infantiles de Dinocho para aprender jugando: primer día de escuela, miedo a la oscuridad, aprender a perder y aprender a compartir.\n\n` +
    `En este compilado:\n` +
    `- Canciones infantiles con Dinocho\n` +
    `- Educación emocional para niños\n` +
    `- Rutinas de calma y respiración\n` +
    `- Historias de escuela, amistad, familia y emociones\n\n` +
    `Momentos:\n${chapters}\n\n` +
    `Suscríbete a Padres en Acción para más canciones, cuentos y aventuras para niños que aprenden jugando.\n\n` +
    `#Dinocho #CancionesInfantiles #EducacionEmocional #VideosParaNinos\n\n` +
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
