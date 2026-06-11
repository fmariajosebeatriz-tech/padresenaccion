import { existsSync } from 'node:fs';
import path from 'node:path';
import {
  createContactSheet,
  extractFrame,
  formatDuration,
  pickProjectVideoPath,
  probeMedia,
  relativeToRoot,
  writeJson,
  writeText
} from './video-toolkit.mjs';
import { ensureDir, loadProject, parseArgs, ROOT_DIR, seconds } from './config.mjs';

const args = parseArgs();

if (args.help || args.h) {
  printUsage();
  process.exit(0);
}

try {
  const result = await main();
  console.log(`Capturas listas: ${result.outputDir}`);
  console.log(`Contact sheet: ${result.contactSheet}`);
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exit(1);
}

async function main() {
  const context = await resolveInput();
  if (!existsSync(context.videoPath)) {
    throw new Error(`No existe el video: ${context.videoPath}`);
  }

  const media = probeMedia(context.videoPath);
  const outputDir = path.resolve(context.projectDir, args['out-dir'] || '01_documentos/review_frames');
  await ensureDir(outputDir);

  const times = resolveTimes(media.duration);
  const captures = [];

  for (const time of times) {
    const label = `${String(Math.round(time)).padStart(4, '0')}s`;
    const outputPath = path.join(outputDir, `frame_${label}.jpg`);
    await extractFrame({
      inputPath: context.videoPath,
      outputPath,
      timeSeconds: time,
      width: Number(args.width || 720)
    });
    captures.push(outputPath);
  }

  const contactSheet = path.join(outputDir, 'contact_sheet.jpg');
  await createContactSheet({
    imagePaths: captures,
    outputPath: contactSheet,
    columns: Number(args.columns || 4),
    tileWidth: Number(args['tile-width'] || 360),
    tileHeight: Number(args['tile-height'] || 203)
  });

  const manifest = {
    generatedAt: new Date().toISOString(),
    video: relativeToRoot(context.videoPath),
    durationSeconds: seconds(media.duration),
    duration: formatDuration(media.duration),
    frames: captures.map(relativeToRoot),
    contactSheet: relativeToRoot(contactSheet)
  };
  await writeJson(path.join(outputDir, 'review_frames.json'), manifest);
  await writeText(path.join(outputDir, 'review_frames.md'), buildMarkdown(manifest));

  return {
    outputDir,
    contactSheet
  };
}

async function resolveInput() {
  if (args.file) {
    const videoPath = path.resolve(ROOT_DIR, args.file);
    return {
      videoPath,
      projectDir: path.dirname(videoPath)
    };
  }

  const { config, projectDir } = await loadProject(args.project || 'Videos/Dinocho_Tiene_Miedo_a_la_Oscuridad');
  return {
    videoPath: pickProjectVideoPath(projectDir, config, args.input),
    projectDir
  };
}

function resolveTimes(duration) {
  if (args.times) {
    return String(args.times)
      .split(',')
      .map((value) => Number(value.trim()))
      .filter((value) => Number.isFinite(value) && value >= 0);
  }

  const every = Number(args.every || 0);
  if (every > 0) {
    const values = [];
    for (let time = 0; time <= duration; time += every) {
      values.push(time);
    }
    return values;
  }

  const safeDuration = Math.max(1, Number(duration || 0));
  return [
    1,
    safeDuration * 0.2,
    safeDuration * 0.4,
    safeDuration * 0.6,
    safeDuration * 0.8,
    Math.max(0, safeDuration - 2)
  ].map(seconds);
}

function buildMarkdown(manifest) {
  return [
    '# Revision de frames',
    '',
    `Video: ${manifest.video}`,
    `Duracion: ${manifest.duration}`,
    `Contact sheet: ${manifest.contactSheet}`,
    '',
    '## Frames',
    '',
    ...manifest.frames.map((frame) => `- ${frame}`),
    ''
  ].join('\n');
}

function printUsage() {
  console.log(`
Uso:
  node scripts/review-frames.mjs --project Videos/Dinocho_Aprende_a_Perder
  node scripts/review-frames.mjs --file Videos/.../04_render/video.mp4 --times 0,12,24,36

Opciones:
  --every <segundos>     Extrae un frame cada N segundos.
  --times <lista>        Lista de segundos separados por coma.
  --out-dir <carpeta>    Carpeta de salida.
`);
}
